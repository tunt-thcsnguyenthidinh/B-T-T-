
// @google/genai guidelines: Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
import { GoogleGenAI, Modality } from "@google/genai";
import { BirthData, LunarDate } from "../types";

// Helper to ensure fresh client instance with the required environment variable
const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getInterpretation = async (
  data: BirthData, 
  lunar: LunarDate, 
  isLunarInput: boolean, 
  focus: string[] = ['Sự nghiệp', 'Tình duyên', 'Sức khỏe']
) => {
  const ai = getAIClient();
  
  const prompt = `
    Hãy phân tích lá số Bát Tự (Tứ Trụ) và Tử Vi chuyên sâu. 
    Người xem: ${data.name}, Giới tính: ${data.gender}.
    Ngày sinh dương: ${data.day}/${data.month}/${data.year} lúc ${data.hour}:${data.minute}.
    Ngày sinh âm: ${lunar.day}/${lunar.month}/${lunar.year}.
    Can Chi: Năm ${lunar.canChiYear}, Tháng ${lunar.canChiMonth}, Ngày ${lunar.canChiDay}, Giờ ${lunar.canChiHour}.
    
    Tập trung vào các khía cạnh: ${focus.join(', ')}.
    
    Cấu trúc bài luận (Yêu cầu định dạng sinh động, emoji, markdown):
    1. 🌌 Tổng quan Bản Mệnh: Mệnh chủ, cục thế, ưu nhược điểm.
    2. 📜 Luận giải Bát Tự chi tiết: Sự phối hợp Can-Chi, Thần sát.
    3. ⚖️ Phân tích theo trọng tâm: Luận sâu về ${focus.join(', ')}.
    4. 🔮 Dự đoán Tương lai (Tiểu hạn & Đại hạn): Dự đoán xu hướng 3-5 năm tới, đặc biệt năm 2026-2027.
    5. 🧭 Lời khuyên Phong thủy & Cải mệnh: Hành động thực tế để hóa giải hung tinh, tăng cường cát khí.
    
    LƯU Ý: Không sử dụng các ký tự thừa như **, ---, __. Hãy dùng tiêu đề Markdown và danh sách liệt kê rõ ràng.
  `;

  try {
    // Guidelines: Complex text tasks use 'gemini-3-pro-preview'
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("AI interpretation error:", error);
    return "🔮 Thiên cơ đang bị che khuất. Vui lòng thử lại sau.";
  }
};

export const askOracle = async (data: BirthData, question: string, interpretationContext: string) => {
  const ai = getAIClient();
  
  const prompt = `
    Bạn là một bậc thầy Huyền học phương Đông (Tử Vi, Bát Tự, Kinh Dịch).
    Dựa trên lá số của đương số ${data.name} (${data.gender}, sinh ${data.day}/${data.month}/${data.year}),
    và bối cảnh luận giải đã có: ${interpretationContext.substring(0, 1000)}...
    
    Hãy trả lời câu hỏi sau của đương số một cách thấu đáo, chân thành và mang tính định hướng cao:
    Câu hỏi: "${question}"
    
    Yêu cầu quan trọng:
    - Trả lời ngắn gọn, súc tích (dưới 250 chữ).
    - Dùng emoji và ngôn từ nhã nhặn.
    - SỬ DỤNG XUỐNG DÒNG RÕ RÀNG để phân tách các ý chính, giúp người dùng dễ đọc hơn.
    - Tuyệt đối không dùng các ký tự format rác như ** hay #.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "🔮 Thần quẻ đang nghỉ ngơi, hãy hỏi lại vào lúc khác.";
  }
};

export const analyzeDay = async (d: number, m: number, y: number, lunarDay: number, lunarMonth: number) => {
  const ai = getAIClient();
  const prompt = `Hãy đóng vai bậc thầy tử vi, phân tích ngày ${d}/${m}/${y} (Âm lịch ${lunarDay}/${lunarMonth}). 
  Viết 2 dòng phân tích nhanh về hung cát, 1 lời khuyên phong thủy ngắn gọn và 1 câu thơ tứ tuyệt (4 câu) mang phong vị huyền học.
  Format: Phân tích: ... | Lời khuyên: ... | Thơ: ...
  Yêu cầu: Không dùng dấu **, trả lời súc tích.`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (e) {
    return "Hôm nay là ngày lành, vạn sự hanh thông. Hãy cứ vững tin bước tới.";
  }
};

export const generateSpeech = async (text: string) => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Hãy đọc đoạn văn sau bằng giọng NAM ấm áp, trầm ổn, thong thả, mang phong thái của một bậc thầy chiêm tinh thông tuệ: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Enceladus' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("TTS API Error:", error);
    return null;
  }
};
