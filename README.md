# Project-AW
Final Project : Advance Web Application

# Setup Project
## Frontend
```
ng new --no-standalone frontend
npm install bootstrap@4.6
npm install jquery popper.js
ng g c components/name
ng g c pages/name
ng g s service/name
```
## Backend
### Server
```
npm install express
npm install dotenv
npm install mongoose
npm install cors
npm install morgan
npm install nodemon -g –save-dev
```
### Middleware
```
npm i dotenv
npm i jsonwebtoken
npm i bcryptjs
```

# Deploy
ตั้งค่าผ่าน environment variables

| ที่ | ชื่อ | ใช้ทำอะไร | ค่าเริ่มต้น |
| --- | --- | --- | --- |
| backend | `DATABASE_URL` | ที่อยู่ MongoDB | ต้องตั้ง |
| backend | `KEY` | คีย์สำหรับเซ็น token | ต้องตั้ง |
| backend | `CORS_ORIGIN` | ที่อยู่ของหน้าเว็บที่เรียก API ได้ | `http://localhost:4200` |
| backend | `PORT` | port ของ API | `3000` |
| frontend | `API_BASE_URL` | ที่อยู่ของ API | `http://localhost:3000` |
| frontend | `ALLOWED_HOSTS` | โดเมนของเว็บ คั่นด้วย `,` ถ้าไม่ตั้ง เว็บยังใช้ได้แต่ไม่ render ที่ server | ไม่มี |
| frontend | `PORT` | port ของหน้าเว็บ | `4000` |

```
cd frontend
npm run build
API_BASE_URL=https://api.example.com ALLOWED_HOSTS=example.com npm run serve:ssr:frontend
```
ถ้าวางไฟล์บน static hosting โดยไม่ใช้ Node ให้แก้ที่อยู่ API ใน `config.js`
