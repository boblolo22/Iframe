# Auth-Gated App Testing Playbook (Emergent Google Auth)

Reference for testing agent to create a test session and call protected endpoints.

## Step 1: Create Test User & Session (via mongosh)

```bash
mongosh --eval "
use('test_database');
var userId = 'user_test' + Date.now().toString().slice(-8);
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'tester+' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000).toISOString(),
  created_at: new Date().toISOString()
});
print('SESSION_TOKEN=' + sessionToken);
print('USER_ID=' + userId);
"
```

## Step 2: Test backend APIs with Bearer token

```
API_URL=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d'=' -f2)

# Auth check
curl -s "$API_URL/api/auth/me" -H "Authorization: Bearer $SESSION_TOKEN"

# Folders
curl -s "$API_URL/api/folders" -H "Authorization: Bearer $SESSION_TOKEN"
curl -s -X POST "$API_URL/api/folders" -H "Authorization: Bearer $SESSION_TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"Test Folder"}'

# Iframes
curl -s -X POST "$API_URL/api/iframes" -H "Authorization: Bearer $SESSION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Wiki","url":"https://en.wikipedia.org/wiki/HTML"}'

curl -s "$API_URL/api/iframes" -H "Authorization: Bearer $SESSION_TOKEN"
```

## Step 3: Browser testing with cookie

```python
await page.context.add_cookies([{
  "name": "session_token",
  "value": SESSION_TOKEN,
  "domain": "<your-preview-domain>",
  "path": "/",
  "httpOnly": True,
  "secure": True,
  "sameSite": "None"
}])
await page.goto(f"{BASE_URL}/dashboard")
```

## Cleanup

```bash
mongosh --eval "
use('test_database');
db.users.deleteMany({email: /tester\\+/});
db.user_sessions.deleteMany({session_token: /test_session_/});
db.folders.deleteMany({name: /Test /});
db.iframes.deleteMany({title: /Wiki|Test/});
"
```

## Checklist

- [ ] user_sessions documents contain user_id matching users.user_id
- [ ] All queries return data WITHOUT `_id`
- [ ] /api/auth/me returns 200 with user_id
- [ ] Protected routes return 401 without token
- [ ] Folder and iframe create/list/patch/delete scoped per user
