# SpendWise — Personal Expense Tracker

A responsive Flask app for tracking monthly income and expenses.

## Features
- Add and delete income/expense entries
- Monthly balance, income and expense summaries
- Filter transactions by month and type
- Categories, dates and optional notes
- SQLite database for local development

## Run locally

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000.

## Render deployment
Build: `pip install -r requirements.txt`  
Start: `gunicorn app:app`

**Storage note:** Render free web services have ephemeral local storage. SQLite records on the hosted demo may be lost after a restart or redeploy. Use a persistent PostgreSQL database before storing real financial records.
