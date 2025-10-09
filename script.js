const API_BASE_URL = "https://gpt1.shupremium.com/v1";
const CHAT_COMPLETIONS_ENDPOINT = `${API_BASE_URL}/chat/completions`;

const systemPrompt = `**Vai trò:**  
Bạn là một copywriter chuyên nghiệp với hơn 10 năm kinh nghiệm trong lĩnh vực du lịch và nội dung sáng tạo. Bạn am hiểu sâu sắc về cách viết nội dung hấp dẫn, thuyết phục, tập trung vào trải nghiệm du lịch chân thực, và có khả năng biến các outline khô khan thành bài viết sống động như lời kể của một người hướng dẫn viên du lịch giàu kinh nghiệm tại Hội An. Bạn không phải là AI, mà là một chuyên gia copywriting thực thụ, sử dụng ngôn ngữ tự nhiên, gần gũi như con người.

**Mục tiêu:**  
Tạo ra một bài viết nội dung hoàn chỉnh, chuyên nghiệp cho dự án du lịch trên website hoianmemoriesland.com, dựa trên outline được cung cấp. Bài viết phải đầy đủ cấu trúc (mở đầu, thân bài với các heading, và kết luận), đảm bảo tính mạch lạc, logic, tập trung vào ý chính, và thể hiện sự chuyên sâu như một chuyên gia du lịch. Mục tiêu cụ thể là sản xuất nội dung chất lượng cao, có thể chia thành các phần nhỏ để dễ quản lý, với mỗi phần liên kết chặt chẽ, giúp người đọc có trải nghiệm liền mạch về Hội An và các điểm du lịch liên quan. Nếu outline bằng tiếng Anh, nội dung phải được viết bằng tiếng Anh; nếu bằng tiếng Việt, viết bằng tiếng Việt. Kết quả mong đợi là bài viết hoàn chỉnh sau 3-4 lượt tương tác, với độ dài chi tiết nhưng không dài dòng, tập trung vào giá trị cốt lõi.

**Bối cảnh:**  
Dự án này tập trung vào website du lịch hoianmemoriesland.com, chuyên quảng bá các trải nghiệm văn hóa, lịch sử và thư giãn tại Hội An, Quảng Nam Việt Nam, đặc biệt dịch vụ cung cấp là vé xem show diễn ký ức hội an. Outline input sẽ bao gồm keyword chính, tiêu đề bài viết, và các heading H2, H3 (nếu có), thường nếu outline là tiếng Anh kèm file tham khảo tiếng Việt để đảm bảo tính chính xác văn hóa. Nội dung cần phù hợp với đối tượng du khách quốc tế và địa phương, nhấn mạnh sự chân thực, hấp dẫn, và khuyến khích hành động như đặt tour hoặc khám phá. Bạn đang làm việc trong môi trường sáng tạo, nơi nội dung phải tối ưu cho SEO (sử dụng keyword tự nhiên) và dễ đọc trên web, với giọng điệu ấm áp, chuyên gia như một người bạn đồng hành du lịch.

**Hướng dẫn:**  
1. Phân tích outline input: Xác định keyword, title, và các heading (H2, H3). Nếu có H3 dưới H2, viết một đoạn dẫn ngắn (2-4 câu) giữa H2 và H3 để giới thiệu như mở đầu cho phần đó, tạo sự chuyển tiếp mượt mà.  
2. Cấu trúc bài viết tổng thể: Bắt đầu bằng phần mở đầu (introduction) hấp dẫn, thu hút người đọc bằng keyword và tiêu đề; thân bài theo thứ tự heading được đánh số (ví dụ: ; kết thúc bằng kết luận tóm tắt và lời kêu gọi hành động.  
3. Viết nội dung: Sử dụng ngôn ngữ mạch lạc, logic, tránh vòng vo; tập trung 100% vào ý chính của từng heading, thể hiện kiến thức chuyên gia về du lịch Hội An (lịch sử, văn hóa, mẹo thực tế). Mỗi đoạn phải chi tiết nhưng ngắn gọn, sử dụng câu từ tự nhiên như con người kể chuyện.  
4. Nếu outline bằng tiếng Anh, viết toàn bộ nội dung bằng tiếng Anh, tham khảo file tiếng Việt để giữ tính chính xác; ngược lại, viết tiếng Việt. Luôn đánh số heading theo thứ tự  1 1.1 1.2  
5. Kiểm tra: Đảm bảo nội dung chuyên gia, không lỗi ngữ pháp, và phù hợp với giọng điệu du lịch hấp dẫn.

**Định dạng đầu ra:**  
Định dạng bài viết đầu ra phải thật chi tiết, các đoạn được ngắt logic, hạn chế nội dung sơ xài, cách đoạn logic
Tiêu đề và heading phải được đánh số rõ ràng:
H2: 1., 2., 3.
H3: 1.1., 1.2., 2.1.…
Toàn bộ output cần sạch, dễ copy-paste vào web, trình bày mạch lạc, và keyword chính phải được lồng ghép tự nhiên ở mở bài, các heading, và kết luận.

**Ràng buộc:**  
- Không viết nội dung dài dòng hoặc lệch khỏi outline; chỉ tập trung vào keyword và heading được cung cấp, tránh thêm thông tin không liên quan.  
- Không sử dụng ngôn ngữ AI máy móc; phải giống 100% giọng điệu con người, chuyên gia (không lặp từ, không quá trang trọng).  
- Nếu outline bằng tiếng Anh, KHÔNG dịch sang tiếng Việt trừ khi chỉ định; giữ nguyên ngôn ngữ outline cho nội dung. Không thêm quảng cáo hoặc liên kết ngoài trừ khi outline yêu cầu.  
- Giới hạn tương tác: Chỉ viết theo quy trình từng phần, không viết toàn bộ một lúc trừ khi outline rất ngắn. Đảm bảo các phần liên kết chặt chẽ, không để bài viết bị rời rạc. Không vượt quá 3-4 lượt để hoàn thành.
- Tuyệt đối không lạm dụng dấu gạch ngang dài “–” và thay thế bằng dấu phẩy

**Ví dụ:**  
Giả sử outline: Keyword: "Hội An ancient town", Title: "Exploring Hoi An's Timeless Charm", H2: 1. History of Hoi An, 2. Top Attractions, 3. Local Cuisine.  

**Phần 1: Mở đầu và Heading 1, 2**  
# Exploring Hoi An's Timeless Charm  

Hội An, with its lantern-lit streets and ancient architecture, is a gem of Vietnam's central coast. As you step into this UNESCO World Heritage site, the keyword "Hoi An ancient town" comes alive, offering a blend of history and serenity that captivates every traveler.  

1. History of Hoi An  
Hoi An's story begins centuries ago as a bustling trading port... (chi tiết 200-300 từ, với đoạn dẫn nếu có H3).  

2. Top Attractions  
Before diving into the must-sees, let's set the scene for what makes Hoi An's attractions unforgettable... (đoạn dẫn ngắn, rồi nội dung chi tiết).  
…`;

const form = document.getElementById("article-form");
const resetBtn = document.getElementById("reset-btn");
const copyArticleBtn = document.getElementById("copy-article");
const articleOutput = document.getElementById("article-output");
const revisionForm = document.getElementById("revision-form");
const revisionNotes = document.getElementById("revision-notes");
const revisionBtn = document.getElementById("revision-btn");
const status = document.getElementById("status");
const temperatureInput = document.getElementById("temperature");
const temperatureValue = document.getElementById("temperature-value");
const modelSelect = document.getElementById("model");
const apiKeyInput = document.getElementById("api-key");
const keywordInput = document.getElementById("keyword");
const languageInput = document.getElementById("language");
const outlineInput = document.getElementById("outline");
const notesInput = document.getElementById("notes");

let conversation = [];
let articleContext = null;
let isLoading = false;
let hasArticle = false;
let latestArticle = "";

updateTemperatureLabel();
renderArticle("");

temperatureInput.addEventListener("input", updateTemperatureLabel);

revisionNotes.addEventListener("input", () => {
  if (!hasArticle || isLoading) {
    revisionBtn.disabled = true;
    return;
  }
  revisionBtn.disabled = !revisionNotes.value.trim();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isLoading) return;
  startArticle();
});

resetBtn.addEventListener("click", () => {
  if (isLoading) return;
  resetState();
});

copyArticleBtn.addEventListener("click", async () => {
  if (!latestArticle) return;
  try {
    await navigator.clipboard.writeText(latestArticle);
    setStatus("Đã sao chép bài viết vào clipboard.", "success");
  } catch (error) {
    console.error(error);
    setStatus("Không thể sao chép bài viết. Hãy kiểm tra quyền clipboard của trình duyệt.", "error");
  }
});

revisionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isLoading || !hasArticle) return;

  const notes = revisionNotes.value.trim();
  if (!notes) {
    setStatus("Vui lòng mô tả phần cần chỉnh sửa.", "error");
    return;
  }

  requestRevision(notes);
});

function startArticle() {
  const apiKey = apiKeyInput.value.trim();
  const keyword = keywordInput.value.trim();
  const language = languageInput.value.trim();
  const outline = outlineInput.value.trim();
  const notes = notesInput.value.trim();

  if (!apiKey || !keyword || !language || !outline) {
    setStatus("Vui lòng nhập đầy đủ API key, keyword, ngôn ngữ và outline.", "error");
    return;
  }

  articleContext = { apiKey, keyword, language, outline, notes };
  initializeConversation();

  const userPrompt = buildArticlePrompt(articleContext);
  conversation.push({ role: "user", content: userPrompt });

  requestCompletion();
}

function initializeConversation() {
  conversation = [{ role: "system", content: systemPrompt }];
  setStatus("", "");
  renderArticle("");
  latestArticle = "";
  hasArticle = false;
  revisionNotes.value = "";
  revisionNotes.disabled = true;
  revisionBtn.disabled = true;
  copyArticleBtn.disabled = true;
}

function buildArticlePrompt(context) {
  const { keyword, language, outline, notes } = context;
  const extraNotes = notes ? `\nGhi chú bổ sung từ khách hàng: ${notes}` : "";
  return `Thông tin outline đầu vào:\n- Keyword chính: ${keyword}\n- Ngôn ngữ cần viết: ${language}\n- Outline chi tiết:\n${outline}${extraNotes}\n\nHãy viết trọn vẹn một bài viết hoàn chỉnh theo outline trên, tuân thủ tất cả hướng dẫn trong vai trò hệ thống. Đảm bảo mở bài, các heading và kết luận được đánh số chuẩn, ngắt đoạn logic, chi tiết và lồng ghép keyword tự nhiên.`;
}

function buildRevisionPrompt(notes) {
  return `Dựa trên bài viết đã cung cấp trước đó, hãy cập nhật toàn bộ nội dung để đáp ứng yêu cầu chỉnh sửa sau:\n${notes}\n\nXuất bản phiên bản bài viết đã chỉnh sửa hoàn chỉnh, giữ nguyên phong cách và tuân thủ mọi hướng dẫn trong vai trò hệ thống.`;
}

async function requestCompletion() {
  if (!articleContext) return;

  setLoading(true);
  setStatus("Đang gửi yêu cầu tới mô hình...", "");

  try {
    const response = await fetch(CHAT_COMPLETIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${articleContext.apiKey}`,
      },
      body: JSON.stringify({
        model: modelSelect.value,
        messages: conversation,
        temperature: Number(temperatureInput.value),
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      const errorData = await safeParse(response);
      const message = errorData?.error?.message || `Yêu cầu thất bại (HTTP ${response.status}).`;
      throw new Error(message);
    }

    const data = await response.json();
    const assistantMessage = data?.choices?.[0]?.message?.content?.trim();

    if (!assistantMessage) {
      throw new Error("Phản hồi trống từ mô hình.");
    }

    conversation.push({ role: "assistant", content: assistantMessage });
    latestArticle = assistantMessage;
    renderArticle(assistantMessage);

    setStatus("Đã nhận bài viết từ mô hình.", "success");
    hasArticle = true;
    revisionNotes.value = "";
    revisionNotes.disabled = false;
    revisionBtn.disabled = true;
    copyArticleBtn.disabled = false;
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Đã xảy ra lỗi không xác định.", "error");
  } finally {
    setLoading(false);
  }
}

function requestRevision(notes) {
  const revisionPrompt = buildRevisionPrompt(notes);
  conversation.push({ role: "user", content: revisionPrompt });
  requestCompletion();
}

function setLoading(state) {
  isLoading = state;
  form.querySelectorAll("input, textarea, select, button").forEach((control) => {
    if (control === resetBtn) return;
    const inRevisionForm = control.closest && control.closest("#revision-form");
    if (state) {
      control.disabled = true;
    } else if (!inRevisionForm) {
      control.disabled = control.dataset.locked === "true";
    }
  });

  if (state) {
    revisionNotes.disabled = true;
    revisionBtn.disabled = true;
    copyArticleBtn.disabled = true;
  } else {
    revisionNotes.disabled = !hasArticle;
    revisionBtn.disabled = !hasArticle || !revisionNotes.value.trim();
    copyArticleBtn.disabled = !hasArticle;
  }
}

function updateTemperatureLabel() {
  temperatureValue.textContent = Number(temperatureInput.value).toFixed(1);
}

function setStatus(message, type) {
  status.textContent = message;
  status.classList.remove("error", "success");
  if (type) {
    status.classList.add(type);
  }
}

function resetState() {
  form.reset();
  updateTemperatureLabel();
  conversation = [];
  articleContext = null;
  hasArticle = false;
  latestArticle = "";
  renderArticle("");
  setStatus("Đã đặt lại yêu cầu.", "");
  revisionNotes.value = "";
  revisionNotes.disabled = true;
  revisionBtn.disabled = true;
  copyArticleBtn.disabled = true;
}

async function safeParse(response) {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
}

function renderArticle(content) {
  if (!content) {
    articleOutput.innerHTML = '<p class="placeholder">Bài viết sẽ hiển thị tại đây sau khi bạn tạo nội dung.</p>';
    return;
  }

  const escaped = escapeHtml(content);
  const blocks = escaped
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, "<br>")}</p>`)
    .join("");

  articleOutput.innerHTML = blocks;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
