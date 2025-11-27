# ConvertX API Quick Start Guide

Get started with the ConvertX API in 5 minutes.

## Step 1: Start ConvertX

```bash
cd ConvertX
bun run dev
```

Server will start at: http://localhost:3000

## Step 2: Get Your API Key

1. Open http://localhost:3000 in your browser
2. Login (or create account if first run)
3. Click **API Keys** in the header
4. Click **Generate New API Key**
5. Give it a name like "Testing"
6. **Copy the key** (starts with `cx_`) - you won't see it again!

## Step 3: Test the API

Save your API key to an environment variable:

```bash
export API_KEY="cx_paste_your_key_here"
```

Test connectivity:

```bash
curl -H "X-API-Key: $API_KEY" \
  http://localhost:3000/api/v1/converters | jq
```

You should see a JSON response with all available converters.

## Step 4: Convert Your First File

Let's convert an image from JPG to PNG:

```bash
# 1. Create the conversion job
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@/path/to/your/image.jpg" \
  -F "targetFormat=png" \
  http://localhost:3000/api/v1/jobs | jq
```

Save the `jobId` from the response.

```bash
# 2. Check the status (replace JOB_ID with your actual job ID)
export JOB_ID="your-job-id-here"

curl -H "X-API-Key: $API_KEY" \
  http://localhost:3000/api/v1/jobs/$JOB_ID | jq
```

Wait until `status` is `"completed"`.

```bash
# 3. Get the file ID (usually 1 for the first file)
export FILE_ID=$(curl -s -H "X-API-Key: $API_KEY" \
  http://localhost:3000/api/v1/jobs/$JOB_ID | jq -r '.files[0].id')

# 4. Download the converted file
curl -H "X-API-Key: $API_KEY" \
  -o converted.png \
  http://localhost:3000/api/v1/jobs/$JOB_ID/files/$FILE_ID

echo "Downloaded converted.png!"
```

## Step 5: Use the Automation Script

Save this as `convert.sh`:

```bash
#!/bin/bash

API_KEY="${1:-}"
INPUT_FILE="${2:-}"
TARGET_FORMAT="${3:-png}"

if [ -z "$API_KEY" ] || [ -z "$INPUT_FILE" ]; then
  echo "Usage: $0 <api-key> <input-file> [target-format]"
  echo "Example: $0 cx_your_key image.jpg png"
  exit 1
fi

BASE_URL="http://localhost:3000/api/v1"

echo "Converting $INPUT_FILE to $TARGET_FORMAT..."

# Create job
JOB_RESPONSE=$(curl -s -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@$INPUT_FILE" \
  -F "targetFormat=$TARGET_FORMAT" \
  "$BASE_URL/jobs")

JOB_ID=$(echo $JOB_RESPONSE | jq -r '.jobId')

if [ "$JOB_ID" = "null" ] || [ -z "$JOB_ID" ]; then
  echo "Error creating job:"
  echo $JOB_RESPONSE | jq
  exit 1
fi

echo "Job created: $JOB_ID"

# Wait for completion
while true; do
  STATUS=$(curl -s -H "X-API-Key: $API_KEY" \
    "$BASE_URL/jobs/$JOB_ID" | jq -r '.status')

  if [ "$STATUS" = "completed" ]; then
    echo "Conversion completed!"
    break
  elif [ "$STATUS" = "failed" ]; then
    echo "Conversion failed!"
    exit 1
  fi

  echo "Status: $STATUS (waiting...)"
  sleep 2
done

# Download
FILE_ID=$(curl -s -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[0].id')

OUTPUT_NAME=$(curl -s -H "X-API-Key: $API_KEY" \
  "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[0].outputName')

curl -s -H "X-API-Key: $API_KEY" \
  -o "$OUTPUT_NAME" \
  "$BASE_URL/jobs/$JOB_ID/files/$FILE_ID"

echo "Downloaded: $OUTPUT_NAME"
```

Make it executable and use it:

```bash
chmod +x convert.sh
./convert.sh "$API_KEY" image.jpg png
```

## Common Use Cases

### Convert Multiple Files

```bash
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@image1.jpg" \
  -F "files[]=@image2.jpg" \
  -F "files[]=@image3.jpg" \
  -F "targetFormat=webp" \
  http://localhost:3000/api/v1/jobs
```

### Convert Video

```bash
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@video.mp4" \
  -F "targetFormat=webm" \
  -F "converter=ffmpeg" \
  http://localhost:3000/api/v1/jobs
```

### Convert Document

```bash
curl -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@document.docx" \
  -F "targetFormat=pdf" \
  http://localhost:3000/api/v1/jobs
```

### Check What Formats Are Available

```bash
# From JPG
curl -H "X-API-Key: $API_KEY" \
  "http://localhost:3000/api/v1/converters/formats?from=jpg" | jq

# From MP4
curl -H "X-API-Key: $API_KEY" \
  "http://localhost:3000/api/v1/converters/formats?from=mp4" | jq

# From DOCX
curl -H "X-API-Key: $API_KEY" \
  "http://localhost:3000/api/v1/converters/formats?from=docx" | jq
```

## Python Example

```python
import requests
import time

API_KEY = "cx_your_key_here"
BASE_URL = "http://localhost:3000/api/v1"

headers = {"X-API-Key": API_KEY}

# Upload and convert
files = {"files[]": open("image.jpg", "rb")}
data = {"targetFormat": "png"}

response = requests.post(
    f"{BASE_URL}/jobs",
    headers=headers,
    files=files,
    data=data
)

job = response.json()
job_id = job["jobId"]
print(f"Job created: {job_id}")

# Wait for completion
while True:
    status_response = requests.get(
        f"{BASE_URL}/jobs/{job_id}",
        headers=headers
    )
    status = status_response.json()

    if status["status"] == "completed":
        print("Conversion completed!")
        break
    elif status["status"] == "failed":
        print("Conversion failed!")
        exit(1)

    print(f"Status: {status['status']}")
    time.sleep(2)

# Download
file_id = status["files"][0]["id"]
output_name = status["files"][0]["outputName"]

download_response = requests.get(
    f"{BASE_URL}/jobs/{job_id}/files/{file_id}",
    headers=headers
)

with open(output_name, "wb") as f:
    f.write(download_response.content)

print(f"Downloaded: {output_name}")
```

## JavaScript Example

```javascript
const FormData = require('form-data');
const axios = require('axios');
const fs = require('fs');

const API_KEY = 'cx_your_key_here';
const BASE_URL = 'http://localhost:3000/api/v1';

async function convertFile(inputPath, targetFormat) {
  // Upload and convert
  const formData = new FormData();
  formData.append('files[]', fs.createReadStream(inputPath));
  formData.append('targetFormat', targetFormat);

  const createResponse = await axios.post(`${BASE_URL}/jobs`, formData, {
    headers: {
      'X-API-Key': API_KEY,
      ...formData.getHeaders()
    }
  });

  const jobId = createResponse.data.jobId;
  console.log(`Job created: ${jobId}`);

  // Wait for completion
  while (true) {
    const statusResponse = await axios.get(`${BASE_URL}/jobs/${jobId}`, {
      headers: { 'X-API-Key': API_KEY }
    });

    const status = statusResponse.data.status;
    console.log(`Status: ${status}`);

    if (status === 'completed') {
      // Download
      const fileId = statusResponse.data.files[0].id;
      const outputName = statusResponse.data.files[0].outputName;

      const downloadResponse = await axios.get(
        `${BASE_URL}/jobs/${jobId}/files/${fileId}`,
        {
          headers: { 'X-API-Key': API_KEY },
          responseType: 'stream'
        }
      );

      const writer = fs.createWriteStream(outputName);
      downloadResponse.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      console.log(`Downloaded: ${outputName}`);
      break;
    } else if (status === 'failed') {
      console.log('Conversion failed!');
      break;
    }

    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

convertFile('image.jpg', 'png');
```

## Troubleshooting

### Error: "API key required"

Make sure you're including the header:
```bash
-H "X-API-Key: cx_your_actual_key"
```

### Error: "Invalid API key"

- Check that you copied the full key (starts with `cx_`)
- Verify the key wasn't revoked in the web UI
- Make sure you're using the correct base URL

### Error: "Job not found"

- Make sure you're using the correct job ID
- The job might belong to a different user
- Check that the job wasn't deleted

### Error: "No files provided"

For multipart uploads, make sure you're using:
```bash
-F "files[]=@path/to/file"
```
Note the `[]` after `files`.

## Next Steps

- **Full Documentation**: See [API.md](API.md) for complete reference
- **More Examples**: See [API-EXAMPLES.md](API-EXAMPLES.md) for advanced usage
- **Python/JS SDKs**: Full SDK examples in [API.md](API.md)
- **Report Issues**: https://github.com/C4illin/ConvertX/issues

## Support

Need help? Check:
- [Full API Documentation](API.md)
- [Example Scripts](API-EXAMPLES.md)
- [GitHub Issues](https://github.com/C4illin/ConvertX/issues)

Happy converting! 🎉
