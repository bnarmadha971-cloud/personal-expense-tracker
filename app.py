import os, sqlite3
from datetime import date, datetime
from flask import Flask, render_template, request, redirect, url_for, flash

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "change-this-secret")
DB_PATH = os.environ.get("DATABASE_PATH", "expenses.db")

def connect():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL, amount REAL NOT NULL CHECK(amount > 0),
            kind TEXT NOT NULL CHECK(kind IN ('income','expense')),
            category TEXT NOT NULL, transaction_date TEXT NOT NULL, note TEXT DEFAULT ''
        )""")

@app.get("/healthz")
def healthz():
    return {"status": "ok"}

@app.get("/")
def index():
    month = request.args.get("month", date.today().strftime("%Y-%m"))
    kind = request.args.get("kind", "all")
    sql = "SELECT * FROM transactions WHERE substr(transaction_date,1,7)=?"
    args = [month]
    if kind in ("income", "expense"):
        sql += " AND kind=?"
        args.append(kind)
    sql += " ORDER BY transaction_date DESC, id DESC"
    with connect() as con:
        rows = con.execute(sql, args).fetchall()
        totals = con.execute("""SELECT
          COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE 0 END),0) income,
          COALESCE(SUM(CASE WHEN kind='expense' THEN amount ELSE 0 END),0) expenses
          FROM transactions WHERE substr(transaction_date,1,7)=?""", (month,)).fetchone()
    return render_template("index.html", transactions=rows, month=month, kind=kind,
        income=totals["income"], expenses=totals["expenses"],
        balance=totals["income"]-totals["expenses"], today=date.today().isoformat())

@app.post("/add")
def add():
    title, category = request.form.get("title","").strip(), request.form.get("category","").strip()
    kind, tx_date, note = request.form.get("kind",""), request.form.get("transaction_date",""), request.form.get("note","").strip()
    try:
        amount = float(request.form.get("amount","0"))
        datetime.strptime(tx_date, "%Y-%m-%d")
        if not title or not category or amount <= 0 or kind not in ("income","expense"): raise ValueError()
    except (ValueError, TypeError):
        flash("Enter valid details. Amount must be greater than zero.", "error")
        return redirect(url_for("index"))
    with connect() as con:
        con.execute("INSERT INTO transactions(title,amount,kind,category,transaction_date,note) VALUES(?,?,?,?,?,?)",
                    (title,amount,kind,category,tx_date,note))
    flash("Transaction added.", "success")
    return redirect(url_for("index", month=tx_date[:7]))

@app.post("/delete/<int:transaction_id>")
def delete(transaction_id):
    with connect() as con:
        con.execute("DELETE FROM transactions WHERE id=?", (transaction_id,))
    flash("Transaction deleted.", "success")
    return redirect(request.referrer or url_for("index"))

@app.get("/healthz")
def healthz():
    return jsonify({"status": "ok"})


init_db()
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT",5000)))
