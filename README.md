# Kura v4.0.0 — Personal Finance PWA (Vite + React + TypeScript)

โครงสร้างโปรเจกต์ Kura v4.0.0 บน **Vite 6 + React 19 + TypeScript + Tailwind CSS v4** พร้อมเชื่อมต่อกับหลังบ้าน **Google Sheet (`gas/Code.gs`)** ตัวเดิม และตั้งค่า **GitHub Actions Auto-Deploy** ขึ้น GitHub Pages ไว้เรียบร้อยแล้ว

## โครงสร้างหลัก
- `.github/workflows/deploy.yml` — สั่ง `npm install && npm run build` และ deploy `dist/` ขึ้น GitHub Pages อัตโนมัติทุกครั้งที่ push
- `gas/Code.gs` — ไฟล์ Google Apps Script หลังบ้านตัวเดิม (ไม่ต้องแก้สเปรดชีต)
- `src/services/kuraApi.ts` — ตัวเชื่อม `doGet` / `doPost` กับ `Code.gs` (รองรับคีย์ `localStorage` เดิมจาก v3)
- `src/components/glass/` — คอมโพเนนต์ Liquid Glass (`LiquidCard`, `LiquidButton`)
- `components.json` — ตั้งค่า `shadcn` ไว้พร้อมแล้ว สามารถติดตั้งคอมโพเนนต์ WebGL2 จาก Liquid Glass UI ได้ทันที:
  ```bash
  npx shadcn@latest add https://liquidglass.onemorethink.dev/r/action-button.json
  ```

## วิธีรันและพัฒนาต่อ
```bash
npm install
npm run dev
```

## วิธี Deploy บน GitHub Pages
1. นำไฟล์ทั้งหมดขึ้น repo บน GitHub (แนะนำสร้าง branch `v4` หรือ repo ใหม่เพื่อไม่ให้ชนกับ v3)
2. ไปที่ **Settings → Pages → Source** แล้วเลือก **GitHub Actions**
3. ทุกครั้งที่ push โค้ด GitHub จะ build และอัปเดตเว็บให้เองอัตโนมัติ
