# Frontend Test 2026 🚀

> Frontend Developer Challenge

ยินดีต้อนรับสู่ **Frontend Test 2026**! โปรเจกต์นี้เป็นข้อสอบสำหรับการคัดเลือก Frontend Developer ซึ่งจะจำลองการพัฒนาแอปพลิเคชันจริงโดยเน้นเรื่อง Architecture, State Management, Validation และการทำ User Interface

> ในปัจจุบันโปรเจกต์จะประกอบไปด้วยการทดสอบหลัก ได้แก่ The Feature Flag Editor

## 🛠 Tech Stack

โปรเจกต์นี้ถูกเซ็ตอัปพื้นฐานด้วยเทคโนโลยีสมัยใหม่ เพื่อประสบการณ์การพัฒนาที่รวดเร็วและเป็นมาตรฐาน:

- **Framework:** React 19 + [@tanstack/react-start](https://tanstack.com/start/latest)
- **Routing:** [@tanstack/react-router](https://tanstack.com/router/latest)
- **Form Management:** [@tanstack/react-form](https://tanstack.com/form/latest)
- **Validation:** [Zod](https://zod.dev/)
- **Code Editor / JSON Preview:** [@monaco-editor/react](https://github.com/suren-atoyan/monaco-react)
- **Styling:** Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Testing:** [Vitest](https://vitest.dev/)

## 🚀 Getting Started

กรุณาทำตามขั้นตอนด้านล่างเพื่อเริ่มการทดสอบ:

### 1. การติดตั้ง (Installation)

โปรเจกต์นี้ใช้ `pnpm` เป็น Package Manager (หากคุณยังไม่มีสามารถติดตั้งได้ด้วย `npm install -g pnpm`)

```bash
pnpm install
```

### 2. รันรันโปรเจกต์สำหรับการพัฒนา (Development)

```bash
pnpm dev
```

หลังจากรันคำสั่ง โปรเจกต์จะสามารถเข้าถึงได้ผ่าน `http://localhost:3000`

### 3. ส่วนของการทดสอบ (Challenge)

เมื่อเปิดโปรเจกต์ขึ้นมาบน Browser คุณจะพบกับหน้า **Assignment Dashboard**

- ให้กดเข้าไปที่ส่วนของโจทย์การทดสอบ **Feature Flag Editor**
- โค้ดสำหรับการทดสอบของคุณจะเริ่มต้นให้เขียนได้ที่ไฟล์ `/src/pages/code-challenge/feature-flag-form/your-codes/index.tsx`
- คุณสามารถดูรายละเอียดของโจทย์ได้ที่ไฟล์ `/src/pages/code-challenge/feature-flag-form/README.md`

## 📝 Scripts

คุณสามารถใช้คำสั่งพื้นฐานเหล่านี้ในระหว่างการพัฒนาได้:

- `pnpm dev`: เริ่มต้น Development Server ที่ Port 3000
- `pnpm build`: บิวด์โปรเจกต์สำหรับ Production
- `pnpm preview`: จำลอง Production environment หลังจาก Build
- `pnpm test`: รัน Unit Tests ด้วย Vitest
- `pnpm format`: จัด Format โค้ดของคุณด้วย Prettier
- `pnpm lint`: ตรวจสอบความถูกต้องของโค้ดด้วย ESLint
- `pnpm check`: จัด Format โค้ดและแก้ไข Lint รวดเดียว

## 🎯 กฎและกติกา (Rules & Guidelines)

1. **อ่านข้อกำหนดของแต่ละโจทย์ (Requirements) ให้ชัดเจน:** คุณสามารถดูเงื่อนไข และฟีเจอร์ที่ต้องมีได้ในหน้าโจทย์แต่ละข้อ
2. **ใช้ Tools ที่กำหนด:** กรุณาใช้เครื่องมือที่กำหนดใน Requirements เช่น `@tanstack/react-form` และ `zod`
3. **จัดระเบียบโค้ดให้สวยงามและอ่านง่าย:** คำนึงถึงการแบ่ง Components, Naming Conventions, และ Performance ตามมาตรฐานของ Senior Developer
4. **ความสมบูรณ์แบบของ UI/UX:** เนื่องจากโจทย์เป็นการจำลองระบบจริง ให้ทำ UI/UX ออกมาให้ดีและใช้ประโยชน์จาก Tailwind CSS ให้ได้มากที่สุด

ขอให้โชคดี! 🍀

## How to run (candidate)

Run every command from this `frontend/` folder. Design decisions and trade-offs are in [`NOTES.md`](NOTES.md).

### 1. Install

You need Node.js 20.19, or 22.12 and newer, which is the range Vite 7 supports, and pnpm. I tested with Node.js 24.11.0 and pnpm 10.20.0.

```bash
pnpm install
```

### 2. Run the editor

```bash
pnpm dev
```

Open http://localhost:3000/code-challenge/feature-flag-form. The dashboard at http://localhost:3000 also links to it.

The form is on the left and the live JSON preview is on the right. On a phone they stack.

![The editor at 1280px: the form beside the JSON preview](docs/screenshots/editor-desktop.png)

![The editor at 390px with a nested group and its errors shown](docs/screenshots/editor-phone.png)

### 3. Run the tests

```bash
pnpm test                               # 70 Vitest unit and component tests
pnpm exec playwright install chromium   # first time only: downloads the browser
pnpm e2e                                # 10 Playwright tests in Chromium
```

`pnpm e2e` starts the dev server on port 3000, or uses the one that is already running there. It does not change the screenshots above. To regenerate them, run `SCREENSHOTS=1 pnpm e2e` in Bash.

### 4. Type check, lint, format check and build

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm format    # prettier --check, changes no file
pnpm build
```

### If `pnpm` does not start

Run pnpm through Corepack at the version this project uses. Put `corepack pnpm@10.20.0` where each command above says `pnpm`:

```bash
corepack pnpm@10.20.0 install
corepack pnpm@10.20.0 dev
corepack pnpm@10.20.0 exec tsc --noEmit
```

Why: on my machine `pnpm` was not on PATH, and plain `corepack pnpm` picked pnpm 12. Corepack 0.34, which ships with Node.js 24, cannot start pnpm 12. It looks for `bin/pnpm.cjs`, and pnpm 12 ships `bin/pnpm.mjs`.

Node.js 25 and newer do not ship Corepack. There, install pnpm itself with `npm install -g pnpm@10.20.0` and use plain `pnpm`.

`install` ends with a warning that it ignored the build scripts of `msw` and `unrs-resolver`. Nothing here needs them, and every command above passes without them.
