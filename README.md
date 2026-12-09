# Curovia

Curovia is a Bangla and English healthcare planning app. It helps users review information extracted from prescriptions, compare diagnostic providers and prices, track care tasks and medication reminders, and share care plans with family members.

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

## Checks

Run `npm run build` in `frontend`, `mvn test` in `backend`, and `python -m pytest -q` in `ai-service`.

Prescription uploads and local database exports are excluded from version control.
