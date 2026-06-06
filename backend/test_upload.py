import urllib.request
import urllib.parse
import uuid

boundary = uuid.uuid4().hex
body = (
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="clerk_id"\r\n\r\n'
    f'test_id\r\n'
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="target_role"\r\n\r\n'
    f'test_role\r\n'
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="target_company"\r\n\r\n'
    f'\r\n'
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="difficulty"\r\n\r\n'
    f'medium\r\n'
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="resume"; filename="test.pdf"\r\n'
    f'Content-Type: application/pdf\r\n\r\n'
    f'dummy pdf content\r\n'
    f"--{boundary}--\r\n"
).encode('utf-8')

req = urllib.request.Request('http://127.0.0.1:8000/interview/start-with-resume', data=body)
req.add_header('Content-Type', f'multipart/form-data; boundary={boundary}')
req.add_header('Origin', 'http://localhost:3000')

try:
    response = urllib.request.urlopen(req)
    print("Status:", response.status)
    print("Headers:", response.headers)
except urllib.error.HTTPError as e:
    print("HTTP Error:", e.code)
    print("Headers:", e.headers)
except Exception as e:
    print("Exception:", e)
