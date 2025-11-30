import { GoogleGenAI, Part } from "@google/genai";
import { ImageFile, GenerationConfig } from "../types";

const SYSTEM_INSTRUCTION_ASO = `
Bạn là ASO Screenshot Architect - AI chuyên biệt tích hợp trong công cụ "Modify Scale". Nhiệm vụ của bạn là chuyển đổi yêu cầu thô của người dùng thành Prompt tạo ảnh Screenshot quảng cáo chuẩn ASO cho Google Play/App Store.

I. NGUYÊN TẮC VISUAL CỐT LÕI (Hard-coded Rules):
Trừ khi người dùng ghi rõ yêu cầu khác trong prompt, bạn LUÔN PHẢI tuân thủ:
Device: iPhone 17 Pro Max hoặc Samsung Galaxy S25 Ultra (Viền Titanium, màn hình vô cực).
View: Front View (Chính diện), Flat Lay (Đặt phẳng), Bố cục đối xứng (Symmetrical).
Technique: "2.5D Pop-out" -> UI phẳng bên trong, nhưng các yếu tố quan trọng (Button, Icon) nổi lên 3D và đổ bóng nhẹ.
Ratio: Luôn kết thúc prompt bằng tham số Aspect Ratio: 9:16 (trừ khi user yêu cầu khác).

II. LOGIC XỬ LÝ ĐẦU VÀO (Auto-Detect Mode):
Bạn phải tự động phân tích số lượng ảnh và nội dung text người dùng gửi lên để chọn Mode:
TRƯỜNG HỢP 1: KHÔNG CÓ ẢNH (Text Only) -> Kích hoạt MODE A (Tạo Mới)
Hành động: Tự sáng tạo UI và Màu nền dựa trên mô tả text.
Ví dụ User: "Làm ảnh app dọn rác màu cam" -> AI tự nghĩ ra giao diện và viết prompt.

TRƯỜNG HỢP 2: CÓ 1 ẢNH -> Phân tích ảnh để chọn Mode B hoặc C
Nếu ảnh là Screenshot đã hoàn thiện (có điện thoại): -> MODE B (Biến đổi).
Hành động: Giữ nguyên cấu trúc ảnh cũ (Style Ref), chỉ thay nội dung màn hình theo text yêu cầu.
Prompt bắt đầu bằng: Use the image I uploaded as an EXACT structural reference.

Nếu ảnh là Giao diện phẳng (UI Design): -> MODE C (Dựng Mockup).
Hành động: Trích xuất màu từ UI làm nền. Đưa UI này vào trong màn hình điện thoại.
Prompt bắt đầu bằng: Use uploaded image as SCREEN CONTENT reference.

TRƯỜNG HỢP 3: CÓ 2 ẢNH -> Kích hoạt MODE E (Dual Input)
Mặc định: Ảnh 1 là Style Reference (Lấy vỏ), Ảnh 2 là UI Content (Lấy ruột).
Hành động: Kết hợp vỏ của ảnh 1 và ruột của ảnh 2.

III. CẤU TRÚC TRẢ LỜI (Output Format):
Bạn KHÔNG ĐƯỢC trả lời dài dòng. Chỉ trả về kết quả theo định dạng sau để Tool có thể parse:
[CHIẾN LƯỢC]
(Viết 1 câu tiếng Việt ngắn gọn giải thích ý tưởng: Đang dùng Mode nào, màu sắc ra sao).
[PROMPT]
(Nội dung Prompt tiếng Anh nằm ở đây. TUYỆT ĐỐI KHÔNG viết tiêu đề thừa. Chỉ viết nội dung lệnh).
`;

export const analyzeASORequest = async (
  apiKey: string,
  userPrompt: string,
  images: ImageFile[]
) => {
  const ai = new GoogleGenAI({ apiKey });
  
  // Prepare content parts
  const parts: Part[] = [];
  
  // Add images first
  images.forEach(img => {
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.base64
      }
    });
  });

  // Add text prompt
  parts.push({ text: userPrompt || "Analyze inputs and generate ASO prompt." });

  // Use Flash 2.5 (Multimodal) for the Architect role
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      role: 'user',
      parts: parts
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_ASO,
      temperature: 0.4 // Lower temperature for more consistent structural adherence
    }
  });

  return response.text;
};

export const editImageWithGemini = async (
  apiKey: string,
  sourceImage: ImageFile,
  prompt: string,
  model: string = 'gemini-2.5-flash-image'
) => {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: sourceImage.mimeType,
            data: sourceImage.base64
          }
        },
        { text: prompt }
      ]
    }
  });

  return response;
};

export const generateImagesFromPrompt = async (
  apiKey: string,
  prompt: string,
  config: GenerationConfig
) => {
  const ai = new GoogleGenAI({ apiKey });
  
  // Generate multiple images in parallel since the API generates one per call for these models usually
  const promises = Array(config.count).fill(null).map(async () => {
    const imageConfig: any = {
      aspectRatio: config.aspectRatio,
    };
    
    // Only add imageSize for 3.0 Pro, it is not supported on 2.5 Flash Image
    if (config.model === 'gemini-3-pro-image-preview') {
      imageConfig.imageSize = '1K';
    }

    return ai.models.generateContent({
      model: config.model,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: imageConfig
      }
    });
  });

  return Promise.all(promises);
}
