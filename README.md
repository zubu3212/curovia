# Curovia

Curovia is a Bangla and English healthcare planning app. It helps users review information extracted from prescriptions, compare diagnostic providers and prices, track care tasks and medication reminders, and share care plans with family members.

## Frontend tour

| Screen | What you can do |
| --- | --- |
| Patient dashboard | See your active care plan and medication status at a glance. |
| Prescription upload and review | Upload a prescription, review extracted items, and confirm or correct them before planning. |
| Provider search and price comparison | Browse diagnostic centers and compare listed prices for a selected service. |
| Care plan and task tracking | Generate a plan, activate it, and track scheduled tasks. |
| Medication tracker | Record medications, track doses, and configure reminders. |
| Family sharing | Grant or revoke another account’s access to your care plan. |
| Admin dashboard | Manage providers, services, and prices, and review user accounts. |

## Run locally

Install Node.js, Java 25, Maven, Python, and a MySQL-compatible database. Start the database on port 3306. The backend defaults to the local XAMPP configuration. Override `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` for your setup. Hibernate creates or updates the schema. Load your own provider and pricing data to populate the comparison screens.

Start these services in separate terminals from the repository root.

```powershell
cd ai-service
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```powershell
cd backend
mvn spring-boot:run
```

```powershell
cd frontend
npm ci
npm run dev
```

Open [Curovia](http://localhost:5173). The backend listens on port 8085 and the [AI health endpoint](http://127.0.0.1:8000/health) listens on port 8000. Set `CUROVIA_JWT_SECRET` to a stable random secret of at least 32 bytes if sessions should survive backend restarts. See [model setup](ai-service/MODEL_HANDOFF.md) for OCR details.

## Local admin setup

1. Register a dedicated account with the username `local_admin` and a unique password of your choice.
2. From your local database console, connect to the Curovia database and run:

   ```sql
   UPDATE users SET role = 'ADMIN' WHERE username = 'local_admin';
   ```

3. Sign out and back in using `local_admin` and the password you chose. Open [Admin dashboard](http://localhost:5173/admin).

Keep the password in your password manager. Each installation creates its own admin account.

## Checks

Run `npm run build` in `frontend`, `mvn test` in `backend`, and `python -m pytest -q` in `ai-service`.

Prescription uploads and local database exports are excluded from version control.



<img width="1393" height="857" alt="image" src="https://github.com/user-attachments/assets/339b4538-c4f9-48fb-a11f-692016853d47" />

<img width="946" height="812" alt="image" src="https://github.com/user-attachments/assets/6150636a-cd1c-4e52-abbf-41fe4a6dea7a" />

<img width="1917" height="873" alt="image" src="https://github.com/user-attachments/assets/fd53ea3e-4900-4193-b00c-6abacb8b2390" />

<img width="1915" height="786" alt="image" src="https://github.com/user-attachments/assets/dac07c58-bde6-4ad6-ba4b-618b21389493" />

<img width="1497" height="783" alt="image" src="https://github.com/user-attachments/assets/a80fa1a1-d0d8-4dbb-b902-ce849a240c96" />

<img width="1121" height="580" alt="image" src="https://github.com/user-attachments/assets/5e6975c5-2253-4c5a-890c-38bcc4c3152b" />

<img width="1518" height="776" alt="image" src="https://github.com/user-attachments/assets/42ec41ae-1225-4f17-bc46-74109652360d" />

<img width="1558" height="782" alt="image" src="https://github.com/user-attachments/assets/c9f65ccf-3994-48eb-8a6a-337641b74163" />

<img width="1252" height="573" alt="image" src="https://github.com/user-attachments/assets/39cdff16-2142-407d-a9de-ae6f28587654" />

<img width="1895" height="847" alt="image" src="https://github.com/user-attachments/assets/92d11c3b-16ed-4357-b020-34ad2e452224" />

<img width="1911" height="862" alt="image" src="https://github.com/user-attachments/assets/89e91e00-9047-45d5-9c09-f41a379982a2" />

<img width="1507" height="662" alt="image" src="https://github.com/user-attachments/assets/3e256d8a-5038-4f6f-aa15-ee90e0d167a9" />

<img width="1917" height="862" alt="image" src="https://github.com/user-attachments/assets/cec544be-dba3-46b4-81ab-dcae5948a179" />

<img width="1902" height="880" alt="image" src="https://github.com/user-attachments/assets/e15aba86-1724-416c-bb54-0a185d4da1bb" />

<img width="993" height="705" alt="image" src="https://github.com/user-attachments/assets/12fcd6ed-ec9e-45cb-acfa-51822a8a4cbb" />

