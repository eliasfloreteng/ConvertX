# ConvertX REST API Documentation

## Overview

The ConvertX REST API provides programmatic access to file conversion functionality. All API endpoints are prefixed with `/api/v1` and return JSON responses.

## Base URL

```
http://localhost:3000/api/v1
```

## Authentication

API requests are authenticated using API keys passed in the `X-API-Key` header:

```bash
curl -H "X-API-Key: cx_your_api_key_here" https://your-domain.com/api/v1/converters
```

### Getting an API Key

1. Log into the ConvertX web interface
2. Navigate to **API Keys** in the header menu
3. Click **Generate New API Key**
4. Give your key a descriptive name (e.g., "My Application")
5. Copy the key immediately - it will only be shown once!

### API Key Format

API keys follow the format: `cx_` + 43 random characters

Example: `cx_AbCd1234EfGh5678IjKl9012MnOp3456QrSt7890Uvw`

## Error Handling

All errors return JSON with the following structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "statusCode": 400
  }
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `INVALID_API_KEY` | 401 | API key is missing, invalid, or revoked |
| `NOT_FOUND` | 404 | Resource (job, file) not found |
| `VALIDATION_ERROR` | 400 | Invalid request parameters |
| `PARSE_ERROR` | 400 | Failed to parse request body |
| `INTERNAL_ERROR` | 500 | Server error |

## Endpoints

### Converter Information

#### List All Converters

Get information about all available converters and supported formats.

```http
GET /api/v1/converters
```

**Response:**

```json
{
  "converters": {
    "imagemagick": {
      "from": ["jpg", "png", "gif", ...],
      "to": ["pdf", "webp", "avif", ...]
    },
    "ffmpeg": {
      "from": ["mp4", "avi", "mov", ...],
      "to": ["mp3", "wav", "webm", ...]
    },
    ...
  }
}
```

**Example:**

```bash
curl -H "X-API-Key: cx_your_key" \
  http://localhost:3000/api/v1/converters
```

---

#### Get Possible Target Formats

Get available output formats for a specific input format.

```http
GET /api/v1/converters/formats?from={format}
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `from` | string | Yes | Input file format (e.g., "jpg", "mp4") |

**Response:**

```json
{
  "from": "jpg",
  "targets": {
    "imagemagick": ["png", "pdf", "webp", "avif"],
    "vips": ["png", "tiff", "webp"]
  }
}
```

**Example:**

```bash
curl -H "X-API-Key: cx_your_key" \
  "http://localhost:3000/api/v1/converters/formats?from=jpg"
```

---

### Job Management

#### Create Conversion Job

Upload files and start a conversion job.

```http
POST /api/v1/jobs
```

**Content-Type:** `multipart/form-data`

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `files[]` | File[] | Yes | One or more files to convert |
| `targetFormat` | string | Yes | Target format (e.g., "pdf", "png") |
| `converter` | string | No | Specific converter to use (auto-selected if omitted) |

**Response:**

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "pending",
  "numFiles": 2,
  "createdAt": "2025-11-27T15:00:00.000Z"
}
```

**Example:**

```bash
curl -X POST \
  -H "X-API-Key: cx_your_key" \
  -F "files[]=@image1.jpg" \
  -F "files[]=@image2.jpg" \
  -F "targetFormat=png" \
  http://localhost:3000/api/v1/jobs
```

---

#### Get Job Status

Get the status of a conversion job and list of converted files.

```http
GET /api/v1/jobs/{jobId}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `jobId` | string | Job ID returned from job creation |

**Response:**

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "numFiles": 2,
  "completedFiles": 2,
  "createdAt": "2025-11-27T15:00:00.000Z",
  "files": [
    {
      "id": 1,
      "inputName": "image1.jpg",
      "outputName": "image1.png",
      "status": "Done",
      "downloadUrl": "/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000/files/1"
    },
    {
      "id": 2,
      "inputName": "image2.jpg",
      "outputName": "image2.png",
      "status": "Done",
      "downloadUrl": "/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000/files/2"
    }
  ]
}
```

**Job Statuses:**

- `pending` - Job created, conversion starting
- `processing` - Conversion in progress
- `completed` - All files converted successfully
- `failed` - Conversion failed

**File Statuses:**

- `Done` - File converted successfully
- `Failed` - File conversion failed
- `File type not supported` - Input/output format combination not supported

**Example:**

```bash
curl -H "X-API-Key: cx_your_key" \
  http://localhost:3000/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000
```

---

#### Download Converted File

Download a specific converted file.

```http
GET /api/v1/jobs/{jobId}/files/{fileId}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `jobId` | string | Job ID |
| `fileId` | number | File ID from job status response |

**Response:** Binary file with appropriate `Content-Type` and `Content-Disposition` headers.

**Example:**

```bash
curl -H "X-API-Key: cx_your_key" \
  -o converted_image.png \
  http://localhost:3000/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000/files/1
```

---

#### Download All Files as Archive

Download all converted files as a tar archive.

```http
GET /api/v1/jobs/{jobId}/archive
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `jobId` | string | Job ID |

**Response:** Binary tar file containing all converted files.

**Example:**

```bash
curl -H "X-API-Key: cx_your_key" \
  -o converted_files.tar \
  http://localhost:3000/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000/archive
```

---

#### List Jobs

List all conversion jobs for the authenticated user.

```http
GET /api/v1/jobs
```

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `limit` | number | No | 50 | Number of jobs to return (max 100) |
| `offset` | number | No | 0 | Number of jobs to skip (for pagination) |
| `status` | string | No | - | Filter by status: "pending", "completed", "failed" |

**Response:**

```json
{
  "jobs": [
    {
      "jobId": "550e8400-e29b-41d4-a716-446655440000",
      "status": "completed",
      "numFiles": 2,
      "createdAt": "2025-11-27T15:00:00.000Z"
    }
  ],
  "total": 1,
  "limit": 50,
  "offset": 0
}
```

**Example:**

```bash
# Get first 10 completed jobs
curl -H "X-API-Key: cx_your_key" \
  "http://localhost:3000/api/v1/jobs?status=completed&limit=10"
```

---

#### Delete Job

Delete a conversion job and all associated files.

```http
DELETE /api/v1/jobs/{jobId}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `jobId` | string | Job ID |

**Response:**

```json
{
  "success": true
}
```

**Example:**

```bash
curl -X DELETE \
  -H "X-API-Key: cx_your_key" \
  http://localhost:3000/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000
```

---

## API Key Management

These endpoints require JWT cookie authentication (web UI login), not API key authentication.

#### Generate API Key

Create a new API key.

```http
POST /api/v1/auth/apikey
```

**Request Body:**

```json
{
  "name": "My Application"
}
```

**Response:**

```json
{
  "apiKey": "cx_AbCd1234EfGh5678IjKl9012MnOp3456QrSt7890Uvw",
  "name": "My Application",
  "createdAt": "2025-11-27T15:00:00.000Z"
}
```

⚠️ **Important:** The full API key is only returned once. Store it securely!

---

#### List API Keys

Get all API keys for the authenticated user.

```http
GET /api/v1/auth/apikeys
```

**Response:**

```json
{
  "apiKeys": [
    {
      "id": 1,
      "name": "My Application",
      "prefix": "cx_AbCd123",
      "createdAt": "2025-11-27T15:00:00.000Z",
      "lastUsedAt": "2025-11-27T16:00:00.000Z"
    }
  ]
}
```

---

#### Revoke API Key

Delete an API key.

```http
DELETE /api/v1/auth/apikeys/{id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | number | API key ID |

**Response:**

```json
{
  "success": true
}
```

---

## Complete Workflow Example

Here's a complete example of converting images using the API:

```bash
#!/bin/bash

API_KEY="cx_your_api_key_here"
BASE_URL="http://localhost:3000/api/v1"

# 1. Check available converters
echo "Checking available converters..."
curl -s -H "X-API-Key: $API_KEY" \
  "$BASE_URL/converters/formats?from=jpg" | jq

# 2. Upload files and create job
echo "Creating conversion job..."
JOB_RESPONSE=$(curl -s -X POST \
  -H "X-API-Key: $API_KEY" \
  -F "files[]=@photo1.jpg" \
  -F "files[]=@photo2.jpg" \
  -F "targetFormat=png" \
  "$BASE_URL/jobs")

JOB_ID=$(echo $JOB_RESPONSE | jq -r '.jobId')
echo "Job created: $JOB_ID"

# 3. Poll job status
echo "Waiting for conversion to complete..."
while true; do
  STATUS=$(curl -s -H "X-API-Key: $API_KEY" \
    "$BASE_URL/jobs/$JOB_ID" | jq -r '.status')

  echo "Status: $STATUS"

  if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
    break
  fi

  sleep 2
done

# 4. Download converted files
if [ "$STATUS" = "completed" ]; then
  echo "Downloading converted files..."

  # Get file IDs
  curl -s -H "X-API-Key: $API_KEY" \
    "$BASE_URL/jobs/$JOB_ID" | jq -r '.files[] | "\(.id) \(.outputName)"' | \
  while read FILE_ID OUTPUT_NAME; do
    echo "Downloading $OUTPUT_NAME..."
    curl -H "X-API-Key: $API_KEY" \
      -o "$OUTPUT_NAME" \
      "$BASE_URL/jobs/$JOB_ID/files/$FILE_ID"
  done

  echo "All files downloaded!"
fi
```

---

## Rate Limits

Currently, there are no enforced rate limits, but please use the API responsibly.

---

## Supported Formats

ConvertX supports conversion between hundreds of file formats across 18 different converter engines:

- **Images**: JPG, PNG, GIF, WebP, AVIF, HEIC, TIFF, BMP, SVG, PSD, etc.
- **Documents**: PDF, DOCX, ODT, EPUB, HTML, Markdown, LaTeX, etc.
- **Video**: MP4, AVI, MOV, WebM, MKV, FLV, etc.
- **Audio**: MP3, WAV, AAC, FLAC, OGG, etc.
- **Data**: JSON, YAML, TOML, CSV, XML
- **3D Models**: OBJ, FBX, GLTF, STL, etc.

For a complete list of supported formats, use the `GET /api/v1/converters` endpoint.

---

## Best Practices

1. **Store API Keys Securely**: Never commit API keys to version control or expose them in client-side code.

2. **Poll Responsibly**: When checking job status, wait at least 1-2 seconds between requests.

3. **Handle Errors**: Always check response status codes and handle errors appropriately.

4. **Clean Up**: Delete jobs after downloading files to free up server storage.

5. **File Size**: Be mindful of file sizes - very large files may take significant time to convert.

6. **Batch Processing**: For multiple files, upload them all in a single job rather than creating separate jobs.

---

## SDK Examples

### Python

```python
import requests
import time

class ConvertXClient:
    def __init__(self, api_key, base_url="http://localhost:3000/api/v1"):
        self.api_key = api_key
        self.base_url = base_url
        self.headers = {"X-API-Key": api_key}

    def get_converters(self):
        """Get all available converters"""
        response = requests.get(
            f"{self.base_url}/converters",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()

    def get_formats(self, from_format):
        """Get available target formats for input format"""
        response = requests.get(
            f"{self.base_url}/converters/formats",
            headers=self.headers,
            params={"from": from_format}
        )
        response.raise_for_status()
        return response.json()

    def create_job(self, files, target_format, converter=None):
        """Create a conversion job

        Args:
            files: List of file paths or file objects
            target_format: Target format (e.g., "png", "pdf")
            converter: Optional specific converter to use
        """
        files_data = []
        for file_path in files:
            if isinstance(file_path, str):
                files_data.append(('files[]', open(file_path, 'rb')))
            else:
                files_data.append(('files[]', file_path))

        data = {"targetFormat": target_format}
        if converter:
            data["converter"] = converter

        response = requests.post(
            f"{self.base_url}/jobs",
            headers=self.headers,
            files=files_data,
            data=data
        )
        response.raise_for_status()
        return response.json()

    def get_job_status(self, job_id):
        """Get job status"""
        response = requests.get(
            f"{self.base_url}/jobs/{job_id}",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()

    def wait_for_job(self, job_id, poll_interval=2):
        """Wait for job to complete

        Returns:
            Final job status dict
        """
        while True:
            status = self.get_job_status(job_id)
            if status["status"] in ["completed", "failed"]:
                return status
            time.sleep(poll_interval)

    def download_file(self, job_id, file_id, output_path):
        """Download a converted file"""
        response = requests.get(
            f"{self.base_url}/jobs/{job_id}/files/{file_id}",
            headers=self.headers,
            stream=True
        )
        response.raise_for_status()

        with open(output_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)

    def download_archive(self, job_id, output_path):
        """Download all files as tar archive"""
        response = requests.get(
            f"{self.base_url}/jobs/{job_id}/archive",
            headers=self.headers,
            stream=True
        )
        response.raise_for_status()

        with open(output_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)

    def delete_job(self, job_id):
        """Delete a job"""
        response = requests.delete(
            f"{self.base_url}/jobs/{job_id}",
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()

# Example usage
client = ConvertXClient(api_key="cx_your_api_key")

# Create job
job = client.create_job(
    files=["photo1.jpg", "photo2.jpg"],
    target_format="png"
)

print(f"Job created: {job['jobId']}")

# Wait for completion
status = client.wait_for_job(job['jobId'])

# Download files
for file in status['files']:
    if file['status'] == 'Done':
        client.download_file(
            job['jobId'],
            file['id'],
            file['outputName']
        )
        print(f"Downloaded: {file['outputName']}")

# Clean up
client.delete_job(job['jobId'])
```

### JavaScript/Node.js

```javascript
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class ConvertXClient {
  constructor(apiKey, baseUrl = 'http://localhost:3000/api/v1') {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.headers = { 'X-API-Key': apiKey };
  }

  async getConverters() {
    const response = await axios.get(`${this.baseUrl}/converters`, {
      headers: this.headers
    });
    return response.data;
  }

  async getFormats(fromFormat) {
    const response = await axios.get(`${this.baseUrl}/converters/formats`, {
      headers: this.headers,
      params: { from: fromFormat }
    });
    return response.data;
  }

  async createJob(files, targetFormat, converter = null) {
    const formData = new FormData();

    files.forEach(filePath => {
      formData.append('files[]', fs.createReadStream(filePath));
    });

    formData.append('targetFormat', targetFormat);
    if (converter) {
      formData.append('converter', converter);
    }

    const response = await axios.post(`${this.baseUrl}/jobs`, formData, {
      headers: {
        ...this.headers,
        ...formData.getHeaders()
      }
    });
    return response.data;
  }

  async getJobStatus(jobId) {
    const response = await axios.get(`${this.baseUrl}/jobs/${jobId}`, {
      headers: this.headers
    });
    return response.data;
  }

  async waitForJob(jobId, pollInterval = 2000) {
    while (true) {
      const status = await this.getJobStatus(jobId);
      if (['completed', 'failed'].includes(status.status)) {
        return status;
      }
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }

  async downloadFile(jobId, fileId, outputPath) {
    const response = await axios.get(
      `${this.baseUrl}/jobs/${jobId}/files/${fileId}`,
      {
        headers: this.headers,
        responseType: 'stream'
      }
    );

    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  }

  async deleteJob(jobId) {
    const response = await axios.delete(`${this.baseUrl}/jobs/${jobId}`, {
      headers: this.headers
    });
    return response.data;
  }
}

// Example usage
(async () => {
  const client = new ConvertXClient('cx_your_api_key');

  // Create job
  const job = await client.createJob(
    ['photo1.jpg', 'photo2.jpg'],
    'png'
  );

  console.log(`Job created: ${job.jobId}`);

  // Wait for completion
  const status = await client.waitForJob(job.jobId);

  // Download files
  for (const file of status.files) {
    if (file.status === 'Done') {
      await client.downloadFile(job.jobId, file.id, file.outputName);
      console.log(`Downloaded: ${file.outputName}`);
    }
  }

  // Clean up
  await client.deleteJob(job.jobId);
})();
```

---

## Support

For issues or questions:
- GitHub: https://github.com/C4illin/ConvertX/issues
- Documentation: https://github.com/C4illin/ConvertX

---

## Changelog

### v1.0.0 (2025-11-27)
- Initial API release
- Job management endpoints
- Converter information endpoints
- API key authentication
- Multipart file upload
- Asynchronous job processing
