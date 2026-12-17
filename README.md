# ShopSphere
Local educational e-commerce demo. React/Bootstrap frontend, Django REST API, MySQL, Flask analytics with Pandas, NumPy and Matplotlib. No actual payment. Product stock refreshes every five seconds (polling, not WebSocket). Analytics refreshes when opened. Product management and order status editing use Django admin.

## Windows PowerShell setup
Open this folder in VS Code. In MySQL Workbench run: `CREATE DATABASE shopsphere CHARACTER SET utf8mb4;`

Terminal 1 (project root):
```
Copy-Item .env.example .env
```
Edit `.env` with your MySQL password. Then:
```
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd backend
..\.venv\Scripts\python.exe manage.py makemigrations shop
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py createsuperuser
..\.venv\Scripts\python.exe manage.py shell -c "from shop.models import Product; Product.objects.bulk_create([Product(name='Wireless Headphones',category='Electronics',price=1499,stock=20,icon='🎧'),Product(name='Laptop Backpack',category='Fashion',price=899,stock=30,icon='🎒'),Product(name='Smart Watch',category='Electronics',price=2499,stock=15,icon='⌚'),Product(name='Running Shoes',category='Fashion',price=1999,stock=25,icon='👟')])"
..\.venv\Scripts\python.exe manage.py runserver
```
Terminal 2 (project root):
```
.\.venv\Scripts\python.exe analytics/app.py
```
Terminal 3 (project root; Node.js required):
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Login using superuser for analytics or register a customer. Admin: http://127.0.0.1:8000/admin/ . Place a demo order to populate analytics. Run seed command only once.

This is a local development starter, not production hardened. No real payments, WebSocket, or shipping integration. Do not commit .env. Review and customize the code before submission and describe your actual contribution.
# ShopSphere
Local educational e-commerce demo. React/Bootstrap frontend, Django REST API, MySQL, Flask analytics with Pandas, NumPy and Matplotlib. No actual payment. Product stock refreshes every five seconds (polling, not WebSocket). Analytics refreshes when opened. Product management and order status editing use Django admin.

## Windows PowerShell setup
Open this folder in VS Code. In MySQL Workbench run: `CREATE DATABASE shopsphere CHARACTER SET utf8mb4;`

Terminal 1 (project root):
```
Copy-Item .env.example .env
```
Edit `.env` with your MySQL password. Then:
```
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd backend
..\.venv\Scripts\python.exe manage.py makemigrations shop
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py createsuperuser
..\.venv\Scripts\python.exe manage.py shell -c "from shop.models import Product; Product.objects.bulk_create([Product(name='Wireless Headphones',category='Electronics',price=1499,stock=20,icon='🎧'),Product(name='Laptop Backpack',category='Fashion',price=899,stock=30,icon='🎒'),Product(name='Smart Watch',category='Electronics',price=2499,stock=15,icon='⌚'),Product(name='Running Shoes',category='Fashion',price=1999,stock=25,icon='👟')])"
..\.venv\Scripts\python.exe manage.py runserver
```
Terminal 2 (project root):
```
.\.venv\Scripts\python.exe analytics/app.py
```
Terminal 3 (project root; Node.js required):
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Login using superuser for analytics or register a customer. Admin: http://127.0.0.1:8000/admin/ . Place a demo order to populate analytics. Run seed command only once.

This is a local development starter, not production hardened. No real payments, WebSocket, or shipping integration. Do not commit .env. Review and customize the code before submission and describe your actual contribution.

## Additional Setup Notes

- Generate a unique Django secret key using:

  `python -c "import secrets; print(secrets.token_urlsafe(64))"`

- Add the generated value as `SECRET_KEY` in the root `.env` file.
- Set `DEBUG=True` for local development.
- Product images and the hero background image are excluded from this repository pending license verification.
- This project is intended for local development and educational demonstrations.
- Production deployment requires additional security configuration.