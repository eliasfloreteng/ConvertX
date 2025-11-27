# ConvertX API Quick Examples

Quick reference for common API operations.

## Prerequisites

Set your API key:

```bash
export API_KEY="cx_your_api_key_here"
export BASE_URL="http://localhost:3000/api/v1"
```

## Get API Key

1. Login to ConvertX web interface: http://localhost:3000
2. Navigate to **API Keys** in the header
3. Click **Generate New API Key**
4. Copy the key (shown only once!)

## Quick Examples

### 1. Check Available Converters

```bash
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters" | jq
```

### 2. Get Format Options

Check what formats JPG can be converted to:

```bash
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters/formats?from=jpg" | jq
```

### 3. Convert a Single File

```bash
# Upload and convert
JOB=$(curl -s -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@image.jpg" \
  -F "targetFormat=png" \
  "$BASE_URL/jobs")

# Extract job ID
JOB_ID=$(echo $JOB | jq -r '.jobId')
echo "Job ID: $JOB_ID"

# Check status
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID" | jq

# Download result (when complete)
FILE_ID=$(curl -s -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[0].id')

curl -H "X-API-Key: $API_KEY" \
  -o output.png \
  "$BASE_URL/jobs/$JOB_ID/files/$FILE_ID"
```

### 4. Convert Multiple Files

```bash
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@image1.jpg" \
  -F "files[]=@image2.jpg" \
  -F "files[]=@image3.jpg" \
  -F "targetFormat=webp" \
  "$BASE_URL/jobs"
```

### 5. Download All Files as Archive

```bash
curl -H "X-API-Key: $API_KEY" \
  -o converted.tar \
  "$BASE_URL/jobs/$JOB_ID/archive"
```

### 6. List Your Jobs

```bash
# All jobs
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs" | jq

# Only completed jobs
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs?status=completed" | jq

# With pagination
curl -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs?limit=10&offset=0" | jq
```

### 7. Delete a Job

```bash
curl -X DELETE \
  -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID"
```

## Complete Workflow Script

```bash
#!/bin/bash

API_KEY="cx_your_api_key_here"
BASE_URL="http://localhost:3000/api/v1"

echo "Converting images to PNG..."

# Create job
JOB_RESPONSE=$(curl -s -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@photo1.jpg" \
  -F "files[]=@photo2.jpg" \
  -F "targetFormat=png" \
  "$BASE_URL/jobs")

JOB_ID=$(echo $JOB_RESPONSE | jq -r '.jobId')
echo "Job created: $JOB_ID"

# Poll until complete
while true; do
  STATUS=$(curl -s -H "X-API-Key: $API_KEY" \
    "$BASE_URL/jobs/$JOB_ID" | jq -r '.status')

  echo "Status: $STATUS"

  if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
    break
  fi

  sleep 2
done

# Download if successful
if [ "$STATUS" = "completed" ]; then
  echo "Downloading files..."

  curl -s -H "X-API-Key: $API_KEY" \
    "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[] | "\(.id) \(.outputName)"' | \
  while read FILE_ID OUTPUT_NAME; do
    curl -s -H "X-API-Key: $API_KEY" \
      -o "$OUTPUT_NAME" \
      "$BASE_URL/jobs/$JOB_ID/files/$FILE_ID"
    echo "Downloaded: $OUTPUT_NAME"
  done

  echo "Done!"
else
  echo "Conversion failed"
  exit 1
fi
```

## Video Conversion

```bash
# Convert MP4 to WebM
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@video.mp4" \
  -F "targetFormat=webm" \
  -F "converter=ffmpeg" \
  "$BASE_URL/jobs"
```

## Document Conversion

```bash
# Convert DOCX to PDF
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@document.docx" \
  -F "targetFormat=pdf" \
  -F "converter=libreoffice" \
  "$BASE_URL/jobs"
```

## Data Format Conversion

```bash
# Convert JSON to YAML
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@data.json" \
  -F "targetFormat=yaml" \
  -F "converter=dasel" \
  "$BASE_URL/jobs"
```

## Error Handling

```bash
# Check for errors
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID")

HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)
BODY=$(echo "$RESPONSE" | head -n -1)

if [ "$HTTP_CODE" -ne 200 ]; then
  echo "Error: HTTP $HTTP_CODE"
  echo "$BODY" | jq
  exit 1
fi
```

## Automation Examples

### Watch Folder and Convert

```bash
#!/bin/bash
# watch_and_convert.sh

WATCH_DIR="./input"
OUTPUT_DIR="./output"
API_KEY="cx_your_api_key_here"
BASE_URL="http://localhost:3000/api/v1"

inotifywait -m "$WATCH_DIR" -e create -e moved_to |
while read path action file; do
  if [[ "$file" =~ \.(jpg|jpeg|png)$ ]]; then
    echo "New file detected: $file"

    # Convert to WebP
    JOB_RESPONSE=$(curl -s -X POST \
      -H "X-API-Key: $API_KEY" \
      -F "files[]=@$WATCH_DIR/$file" \
      -F "targetFormat=webp" \
      "$BASE_URL/jobs")

    JOB_ID=$(echo $JOB_RESPONSE | jq -r '.jobId')

    # Wait for completion
    while true; do
      STATUS=$(curl -s -H "X-API-Key: $API_KEY" \
        "$BASE_URL/jobs/$JOB_ID" | jq -r '.status')

      if [ "$STATUS" = "completed" ]; then
        # Download to output directory
        FILE_ID=$(curl -s -H "X-API-Key: $API_KEY" \
          "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[0].id')

        OUTPUT_NAME=$(curl -s -H "X-API-Key: $API_KEY" \
          "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[0].outputName')

        curl -s -H "X-API-Key: $API_KEY" \
          -o "$OUTPUT_DIR/$OUTPUT_NAME" \
          "$BASE_URL/jobs/$JOB_ID/files/$FILE_ID"

        echo "Converted: $file -> $OUTPUT_NAME"
        break
      fi

      sleep 1
    done

    # Cleanup
    curl -s -X DELETE \
      -H "X-API-Key: $API_KEY" \
      "$BASE_URL/jobs/$JOB_ID"
  fi
done
```

### Batch Process Directory

```bash
#!/bin/bash
# batch_convert.sh

INPUT_DIR="./images"
TARGET_FORMAT="png"
API_KEY="cx_your_api_key_here"
BASE_URL="http://localhost:3000/api/v1"

# Find all JPG files and convert in batches of 10
find "$INPUT_DIR" -name "*.jpg" -print0 | xargs -0 -n 10 | \
while IFS= read -r files; do
  echo "Processing batch..."

  # Build curl command with multiple files
  CURL_CMD="curl -s -X POST -H \"X-API-Key: $API_KEY\""

  for file in $files; do
    CURL_CMD="$CURL_CMD -F \"files[]=@$file\""
  done

  CURL_CMD="$CURL_CMD -F \"targetFormat=$TARGET_FORMAT\" $BASE_URL/jobs"

  # Execute
  JOB_RESPONSE=$(eval $CURL_CMD)
  JOB_ID=$(echo $JOB_RESPONSE | jq -r '.jobId')

  echo "Created job: $JOB_ID"

  # Wait and download...
  # (add your wait/download logic here)
done
```

## Testing

```bash
# Test API connectivity
curl -s -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters" > /dev/null && \
  echo "API is reachable" || \
  echo "API is not reachable"

# Test API key validity
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters")

if [ "$HTTP_CODE" = "200" ]; then
  echo "API key is valid"
else
  echo "API key is invalid (HTTP $HTTP_CODE)"
fi
```

## Debugging

Enable verbose output:

```bash
curl -v -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters"
```

See full request/response:

```bash
curl -i -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters"
```

## Additional Resources

- Full API Documentation: [docs/API.md](API.md)
- GitHub Repository: https://github.com/C4illin/ConvertX
- Report Issues: https://github.com/C4illin/ConvertX/issues
