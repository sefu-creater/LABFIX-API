# LabFix Postman Test Cases

Set `baseUrl` to `http://localhost:3000/api` and `token` after login.

## Authentication

1. Register a student using `POST {{baseUrl}}/auth/register`.
2. Login using `POST {{baseUrl}}/auth/login`.
3. Store the returned JWT in `{{token}}`.
4. Call `GET {{baseUrl}}/auth/profile` with `Authorization: Bearer {{token}}`.
5. Confirm requests without a token return `401`.
6. Confirm invalid credentials return `401`.

## Equipment

1. Login as admin.
2. Add equipment using `POST {{baseUrl}}/equipment`.
3. Confirm a student cannot create equipment with `403`.
4. View equipment using `GET {{baseUrl}}/equipment`.
5. Update status using `PUT {{baseUrl}}/equipment/:id`.
6. Confirm a nonexistent ID returns `404`.
7. Attempt deletion after a report exists and confirm `409`.

## Reports

1. Login as student.
2. Submit a report using `POST {{baseUrl}}/reports`.
3. Confirm `GET {{baseUrl}}/reports/my-reports` includes the report.
4. Confirm a student cannot view another student's report.
5. Login as admin and view all reports.
6. Assign a report using `PATCH {{baseUrl}}/reports/:id/assign`.
7. Confirm assigning a non-technician returns `400`.

## Technician tasks

1. Login as technician.
2. Call `GET {{baseUrl}}/reports/assigned`.
3. Update an assigned report to `IN_PROGRESS`.
4. Update it to `RESOLVED`.
5. Attempt to update another technician's report and confirm `403`.
6. Confirm invalid status transitions return `400`.

## User management

1. Login as admin and call `GET {{baseUrl}}/users`.
2. Create a technician using `POST {{baseUrl}}/users`.
3. Update a permitted role using `PATCH {{baseUrl}}/users/:id/role`.
4. Confirm the endpoint rejects a self role change.
