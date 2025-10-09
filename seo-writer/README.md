# SEO Article Writer MVP

MVP thuần HTML/CSS/JS giúp soạn thảo bài SEO với hỗ trợ LLM. Có hai cách chạy:

## Phương án A – Static frontend

1. Mở thư mục `seo-writer/` trong VS Code.
2. Dùng bất kỳ static server nào, ví dụ:

```bash
cd seo-writer
python -m http.server 5500
```

3. Mở `http://localhost:5500` trên trình duyệt.
4. Dán API key vào ô cấu hình (có cảnh báo), chọn model/base URL nếu cần và bắt đầu sử dụng.

## Phương án B – Proxy Node.js

1. Sao chép file cấu hình môi trường:

```bash
cp .env.example .env
```

2. Điền `SHU_API_KEY=sk-...` vào `.env` (không commit).
3. Cài dependency và chạy server proxy:

```bash
npm install
npm run dev
```

4. Server lắng nghe tại `http://localhost:3000`. Frontend chọn chế độ "Proxy mode" và để trống Base URL nếu đã cấu hình trong `.env`.

## Chức năng chính

- Tạo outline chuẩn SEO với đánh số H2/H3.
- Sinh nội dung lần lượt 2 mục H2, hỗ trợ tiếp tục, regenerate và improve từng block.
- Audit on-page với checklist (kết hợp rule cục bộ và kết quả LLM).
- Gợi ý internal links từ danh sách URL nội bộ.
- Sinh meta title/description, JSON-LD Article & FAQ (tuỳ chọn).
- Xuất Markdown và HTML tối giản có thẻ `<article>`.
- Lưu API key tuỳ chọn vào localStorage (sau khi bật checkbox).

## Cấu trúc thư mục

```
seo-writer/
├── index.html
├── styles.css
├── app.js
├── llmClient.js
├── server.js
├── package.json
├── .env.example
├── prompts/
│   ├── system.txt
│   ├── outline.txt
│   ├── section.txt
│   ├── audit.txt
│   ├── meta_schema.txt
│   └── internal_link.txt
└── utils/
    ├── audit_rules.js
    ├── export.js
    └── markdown.js
```

## Lưu ý bảo mật

- API key không được hardcode. Frontend chỉ lưu vào localStorage khi người dùng bật "Lưu API key".
- Proxy đọc key từ biến môi trường `SHU_API_KEY`.
- Không commit file `.env`.
