# IDSS — PESTEL Intelligence

Intelligent Decision Support System for Thai News Classification using LLMs.

## Deploy to Vercel (5 นาที)

### Step 1: Push to GitHub
```bash
cd idss-app
git init
git add .
git commit -m "IDSS PESTEL Analyzer"
```
สร้าง repo ใหม่ที่ github.com แล้ว push:
```bash
git remote add origin https://github.com/YOUR_USERNAME/idss-pestel.git
git push -u origin main
```

### Step 2: Deploy to Vercel
1. ไปที่ **vercel.com** → Sign up ด้วย GitHub
2. กด **New Project** → Import repo ที่เพิ่งสร้าง
3. กด **Deploy** (ไม่ต้องตั้งค่าอะไร)
4. รอ 1-2 นาที → ได้ URL เช่น `idss-pestel.vercel.app`

### Step 3: ใช้งาน
1. เปิด URL ที่ได้
2. ใส่ OpenRouter API Key
3. วาง/พิมพ์ข่าวภาษาไทย
4. กด Analyze

## Run locally
```bash
npm install
npm run dev
```
เปิด http://localhost:3000

## Architecture
```
User → Next.js Frontend → API Route → OpenRouter → 3 LLMs (parallel)
                                    → AI Agent (sequential)
                                    → Results
```
