// ===== 运营配置 =====
// 可直接改这里重新构建，也可在 index.html 里的 window.CANGLAN_CONFIG 覆盖（无需重新构建）。
const RUNTIME_CONFIG = (typeof window !== "undefined" && window.CANGLAN_CONFIG) || {};
// 数据统计上报地址：留空 = 只记在本机，不上报。
// 后台：Supabase（项目 uxfyueebcughwaciqima），只允许匿名写入、不能读取。表结构见 supabase/schema.sql。
// 公开的 publishable key 可以放在前端；真正的读权限只有项目所有者登录后台才有。
const SUPABASE_URL = "https://uxfyueebcughwaciqima.supabase.co";
const SUPABASE_KEY = "sb_publishable_Pi6coAWcP5N9WHGb-AqQxw_9a1NlKhk";
const SUPABASE_RPC = (fn) => SUPABASE_URL + "/rest/v1/rpc/" + fn + "?apikey=" + SUPABASE_KEY;
const ANALYTICS_ENDPOINT = RUNTIME_CONFIG.analyticsEndpoint ?? SUPABASE_RPC("canglan_ingest_events");
// 反馈提交地址：留空 = 存在本机，并提供“复制反馈”按钮。
const FEEDBACK_ENDPOINT = RUNTIME_CONFIG.feedbackEndpoint ?? SUPABASE_RPC("canglan_ingest_feedback");
// 反馈页底部的玩家群文字（例如“QQ群 123456”），留空则不显示。
const FEEDBACK_GROUP_TEXT = RUNTIME_CONFIG.feedbackGroupText ?? "";
// 玩家群二维码图片地址（可以是 https 链接或 data:image），留空则不显示。
const FEEDBACK_QR_URL = RUNTIME_CONFIG.feedbackQrUrl ?? "";
const GAME_BUILD = "playtest-2026.12.04.1";

// 自动化测试（Playwright 的 navigator.webdriver，或地址带 ?test=1）不上报统计、云存档和竞技场，避免污染后台。
function canglanIsTestClient() {
  try {
    if (typeof navigator !== "undefined" && navigator.webdriver) return true;
    if (typeof location !== "undefined") {
      const q = new URLSearchParams(location.search || "");
      if (q.get("test") === "1") return true;
    }
  } catch {}
  return false;
}
