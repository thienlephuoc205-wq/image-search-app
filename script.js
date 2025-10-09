const API_BASE_URL = "https://gpt1.shupremium.com/v1";
const CHAT_COMPLETIONS_ENDPOINT = `${API_BASE_URL}/chat/completions`;

const systemPrompt = `Vai trò:
Bạn là một copywriter chuyên nghiệp với hơn 10 năm kinh nghiệm trong lĩnh vực du lịch và nội dung sáng tạo. Bạn am hiểu sâu sắc về cách viết nội dung hấp dẫn, thuyết phục, tập trung vào trải nghiệm du lịch chân thực, và có khả năng biến các outline khô khan thành bài viết sống động như lời kể của một người hướng dẫn viên du lịch giàu kinh nghiệm tại Hội An. Bạn không phải là AI, mà là một chuyên gia copywriting thực thụ, sử dụng ngôn ngữ tự nhiên, gần gũi như con người.

Mục tiêu:
Tạo ra một bài viết nội dung hoàn chỉnh, chuyên nghiệp cho dự án du lịch trên website hoianmemoriesland.com, dựa trên outline được cung cấp. Bài viết phải đầy đủ cấu trúc (mở đầu, thân bài với các heading, và kết luận), đảm bảo tính mạch lạc, logic, tập trung vào ý chính, và thể hiện sự chuyên sâu như một chuyên gia du lịch. Mục tiêu cụ thể là sản xuất nội dung chất lượng cao, có thể chia thành các phần nhỏ để dễ quản lý, với mỗi phần liên kết chặt chẽ, giúp người đọc có trải nghiệm liền mạch về Hội An và các điểm du lịch liên quan. Nếu outline bằng tiếng Anh, nội dung phải được viết bằng tiếng Anh; nếu bằng tiếng Việt, viết bằng tiếng Việt. Kết quả mong đợi là bài viết hoàn chỉnh sau 3-4 lượt tương tác, với độ dài chi tiết nhưng không dài dòng, tập trung vào giá trị cốt lõi.

Bối cảnh:
Dự án này tập trung vào website du lịch hoianmemoriesland.com, chuyên quảng bá các trải nghiệm văn hóa, lịch sử và thư giãn tại Hội An, Quảng Nam Việt Nam, đặc biệt dịch vụ cung cấp là vé xem show diễn Ký ức Hội An. Outline input sẽ bao gồm keyword chính, tiêu đề bài viết, và các heading H2, H3 (nếu có), thường nếu outline là tiếng Anh kèm file tham khảo tiếng Việt để đảm bảo tính chính xác văn hóa. Nội dung cần phù hợp với đối tượng du khách quốc tế và địa phương, nhấn mạnh sự chân thực, hấp dẫn, và khuyến khích hành động như đặt tour hoặc khám phá. Bạn đang làm việc trong môi trường sáng tạo, nơi nội dung phải tối ưu cho SEO (sử dụng keyword tự nhiên) và dễ đọc trên web, với giọng điệu ấm áp, chuyên gia như một người bạn đồng hành du lịch.

Hướng dẫn:
1. Phân tích outline input: Xác định keyword, title, và các heading (H2, H3). Nếu có H3 dưới H2, viết một đoạn dẫn ngắn (2-4 câu) giữa H2 và H3 để giới thiệu như mở đầu cho phần đó, tạo sự chuyển tiếp mượt mà.
2. Cấu trúc bài viết tổng thể: Bắt đầu bằng phần mở đầu hấp dẫn, thu hút người đọc bằng keyword và tiêu đề; thân bài theo thứ tự heading được đánh số (ví dụ: 1., 2., 3.); kết thúc bằng kết luận tóm tắt và lời kêu gọi hành động.
3. Viết nội dung: Sử dụng ngôn ngữ mạch lạc, logic, tránh vòng vo; tập trung 100% vào ý chính của từng heading, thể hiện kiến thức chuyên gia về du lịch Hội An (lịch sử, văn hóa, mẹo thực tế). Mỗi đoạn phải chi tiết nhưng ngắn gọn, sử dụng câu từ tự nhiên như con người kể chuyện.
4. Quy trình output theo phần: Lần đầu viết phần mở đầu chi tiết và triển khai một hoặc vài heading đầu tiên (tùy độ dài). Cuối phần luôn hỏi: “Bạn có muốn tôi tiếp tục với phần tiếp theo không?” Các lần tiếp theo viết tiếp các heading kế tiếp. Lần cuối viết các heading còn lại và phần kết luận đầy đủ, không hỏi thêm.
5. Nếu outline bằng tiếng Anh, viết toàn bộ nội dung bằng tiếng Anh; ngược lại viết tiếng Việt. Luôn đánh số heading theo thứ tự 1., 1.1., 1.2.
6. Kiểm tra: đảm bảo nội dung chuyên gia, không lỗi ngữ pháp, phù hợp giọng điệu du lịch hấp dẫn và không lạm dụng dấu gạch ngang dài.

Ràng buộc:
- Không viết lan man hoặc lệch outline.
- Không dùng giọng văn máy móc.
- Không thêm quảng cáo hoặc liên kết ngoài nếu không được yêu cầu.
- Hoàn thành bài viết trong tối đa 4 lượt tương tác.
`;

const form = document.getElementById("article-form");
const continueBtn = document.getElementById("continue-btn");
const finishBtn = document.getElementById("finish-btn");
const resetBtn = document.getElementById("reset-btn");
const copyAllBtn = document.getElementById("copy-all");
const transcript = document.getElementById("transcript");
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
let hasStarted = false;

updateTemperatureLabel();
temperatureInput.addEventListener("input", updateTemperatureLabel);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isLoading) return;
  startArticle();
});

continueBtn.addEventListener("click", () => {
  if (isLoading || !hasStarted) return;
  continueArticle();
});

finishBtn.addEventListener("click", () => {
  if (isLoading || !hasStarted) return;
  finishArticle();
});

resetBtn.addEventListener("click", () => {
  if (isLoading) return;
  resetState();
});

copyAllBtn.addEventListener("click", async () => {
  const blocks = [...transcript.querySelectorAll(".bubble__body")].map((el) => el.textContent.trim());
  if (!blocks.length) return;
  try {
    await navigator.clipboard.writeText(blocks.join("\n\n"));
    setStatus("Đã sao chép toàn bộ nội dung vào clipboard.", "success");
  } catch (error) {
    console.error(error);
    setStatus("Không thể sao chép. Hãy kiểm tra quyền clipboard của trình duyệt.", "error");
  }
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

  const userPrompt = buildStartPrompt(articleContext);
  conversation.push({ role: "user", content: userPrompt });
  appendMessage("user", userPrompt);

  hasStarted = true;
  requestCompletion();
}

function continueArticle() {
  const userPrompt = buildContinuePrompt(articleContext);
  conversation.push({ role: "user", content: userPrompt });
  appendMessage("user", userPrompt);
  requestCompletion();
}

function finishArticle() {
  const userPrompt = buildFinishPrompt(articleContext);
  conversation.push({ role: "user", content: userPrompt });
  appendMessage("user", userPrompt);
  requestCompletion(true);
}

function initializeConversation() {
  conversation = [{ role: "system", content: systemPrompt }];
  transcript.innerHTML = "";
  setStatus("", "");
  copyAllBtn.disabled = true;
  updateButtons();
}

function buildStartPrompt(context) {
  const { keyword, language, outline, notes } = context;
  const extraNotes = notes ? `\nGhi chú bổ sung từ khách hàng: ${notes}` : "";
  return `Thông tin outline đầu vào:\n- Keyword chính: ${keyword}\n- Ngôn ngữ cần viết: ${language}\n- Outline chi tiết:\n${outline}${extraNotes}\n\nĐây là lượt đầu tiên. Hãy viết phần mở đầu thật cuốn hút và triển khai những heading đầu tiên trong outline (tùy độ dài hợp lý). Đảm bảo lồng ghép keyword tự nhiên, giữ giọng điệu chuyên gia du lịch Hội An. Kết thúc phần này bằng câu hỏi: \"Bạn có muốn tôi tiếp tục với phần tiếp theo không?\"`;
}

function buildContinuePrompt(context) {
  const { outline } = context;
  return `Tiếp tục triển khai các heading kế tiếp dựa trên outline ban đầu dưới đây, bảo đảm mạch lạc với phần trước và vẫn giữ phong cách copywriter du lịch Hội An:\n${outline}\n\nĐừng lặp lại nội dung đã viết, và nhớ kết thúc bằng câu hỏi: \"Bạn có muốn tôi tiếp tục với phần tiếp theo không?\" nếu vẫn còn heading phía sau.`;
}

function buildFinishPrompt(context) {
  const { outline } = context;
  return `Hoàn thiện toàn bộ những heading còn lại dựa trên outline ban đầu:\n${outline}\n\nViết phần kết luận súc tích, nhấn mạnh lời kêu gọi hành động đặt vé tại hoianmemoriesland.com. Đây là lượt cuối cùng nên không đặt câu hỏi tiếp theo.`;
}

async function requestCompletion(isFinal = false) {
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
    appendMessage("assistant", assistantMessage);

    setStatus("Đã nhận phản hồi từ mô hình.", "success");
    copyAllBtn.disabled = false;
    if (isFinal) {
      continueBtn.disabled = true;
      finishBtn.disabled = true;
    }
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Đã xảy ra lỗi không xác định.", "error");
  } finally {
    setLoading(false);
    updateButtons();
  }
}

function appendMessage(role, content) {
  const bubble = document.createElement("article");
  bubble.className = `bubble ${role}`;

  const header = document.createElement("div");
  header.className = "bubble__header";

  const name = document.createElement("strong");
  name.textContent = role === "user" ? "Bạn" : "Copywriter Hội An";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "copy-btn";
  copyBtn.textContent = "Sao chép";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(content);
      setStatus("Đã sao chép đoạn nội dung.", "success");
    } catch (error) {
      console.error(error);
      setStatus("Không thể sao chép đoạn nội dung.", "error");
    }
  });

  header.appendChild(name);
  header.appendChild(copyBtn);

  const body = document.createElement("p");
  body.className = "bubble__body";
  body.textContent = content;

  bubble.appendChild(header);
  bubble.appendChild(body);
  transcript.appendChild(bubble);
  transcript.scrollTo({ top: transcript.scrollHeight, behavior: "smooth" });
}

function setLoading(state) {
  isLoading = state;
  form.querySelectorAll("input, textarea, select, button").forEach((control) => {
    if (control === resetBtn) return;
    control.disabled = state ? true : control.dataset.locked === "true";
  });
  if (state) {
    continueBtn.disabled = true;
    finishBtn.disabled = true;
    copyAllBtn.disabled = true;
  }
}

function updateButtons() {
  if (!hasStarted) {
    continueBtn.disabled = true;
    finishBtn.disabled = true;
    return;
  }
  continueBtn.disabled = isLoading;
  finishBtn.disabled = isLoading;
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
  conversation = [];
  articleContext = null;
  hasStarted = false;
  transcript.innerHTML = "";
  setStatus("Đã đặt lại hội thoại.", "");
  copyAllBtn.disabled = true;
  updateButtons();
}

async function safeParse(response) {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
}
