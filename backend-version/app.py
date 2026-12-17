from flask import Flask, request, jsonify, session, redirect
import mysql.connector

DB = {
    "host": "localhost",
    "user": "root",
        "password": "YOUR_MYSQL_PASSWORD",   # <-- apna MySQL password likho
    "database": "inventorypro",
}

# Columns that can be saved in each table
TABLES = {
    "products": ["name", "sku", "category_id", "supplier_id", "quantity", "reorder_level", "price"],
    "categories": ["name", "description"],
    "suppliers": ["name", "email", "phone"],
}

app = Flask(__name__, static_folder="web", static_url_path="")
app.secret_key = "change-this-secret"


def query(sql, values=()):
    con = mysql.connector.connect(**DB)
    try:
        cur = con.cursor(dictionary=True)
        cur.execute(sql, values)
        if cur.with_rows:
            return cur.fetchall()
        con.commit()
        return []
    finally:
        con.close()


@app.before_request
def check_login():
    if request.path.startswith("/api/") and request.path != "/api/login":
        if not session.get("user"):
            return jsonify(error="Please login"), 401


@app.errorhandler(mysql.connector.Error)
def db_error(e):
    if e.errno == 1451:
        return jsonify(error="Is record se products jude hain, pehle unhe delete karo."), 400
    if e.errno == 1062:
        return jsonify(error="Ye naam ya SKU pehle se hai."), 400
    return jsonify(error=str(e)), 400


@app.get("/")
def home():
    return redirect("/index.html" if session.get("user") else "/login.html")


@app.post("/api/login")
def login():
    d = request.json
    rows = query("SELECT id FROM users WHERE email=%s AND password=%s",
                 (d["email"], d["password"]))
    if not rows:
        return jsonify(error="Wrong email or password"), 401
    session["user"] = d["email"]
    session.permanent = bool(d.get("remember"))
    return jsonify(ok=True)


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/api/data")
def data():
    products = query("""SELECT p.*, c.name AS category, s.name AS supplier,
                               DATEDIFF(CURDATE(), p.created_at) AS age
                        FROM products p
                        JOIN categories c ON p.category_id = c.id
                        JOIN suppliers s ON p.supplier_id = s.id
                        ORDER BY p.id""")
    for p in products:
        p["price"] = float(p["price"])
        del p["created_at"]
    return jsonify(
        products=products,
        categories=query("""SELECT c.*, COUNT(p.id) AS products FROM categories c
                            LEFT JOIN products p ON p.category_id = c.id
                            GROUP BY c.id ORDER BY c.id"""),
        suppliers=query("""SELECT s.*, COUNT(p.id) AS products FROM suppliers s
                           LEFT JOIN products p ON p.supplier_id = s.id
                           GROUP BY s.id ORDER BY s.id"""),
    )


@app.post("/api/<table>")
@app.put("/api/<table>/<int:item_id>")
def save(table, item_id=None):
    if table not in TABLES:
        return jsonify(error="Not found"), 404
    cols = TABLES[table]
    values = [request.json.get(c) for c in cols]
    if item_id is None:
        marks = ", ".join(["%s"] * len(cols))
        query(f"INSERT INTO {table} ({', '.join(cols)}) VALUES ({marks})", values)
    else:
        changes = ", ".join(f"{c}=%s" for c in cols)
        query(f"UPDATE {table} SET {changes} WHERE id=%s", values + [item_id])
    return jsonify(ok=True)


@app.delete("/api/<table>/<int:item_id>")
def delete(table, item_id):
    if table not in TABLES:
        return jsonify(error="Not found"), 404
    query(f"DELETE FROM {table} WHERE id=%s", (item_id,))
    return jsonify(ok=True)


if __name__ == "__main__":
    app.run(debug=True)
