<script>
export default {}
</script>

<style>
:root {
  color: #162b25;
  background: #f2f6f3;
  font-family: "PingFang SC", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
  font-size: 16px;
}

page {
  min-height: 100%;
  background:
    radial-gradient(circle at 8% 4%, rgba(20, 99, 78, 0.08) 0%, transparent 36%),
    radial-gradient(circle at 92% 10%, rgba(201, 165, 87, 0.11) 0%, transparent 34%),
    linear-gradient(180deg, #f5f8f5 0%, #eef3ef 100%);
  color: #162b25;
}

.portal-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.shell {
  width: 100%;
  max-width: 620px;
  margin: 0 auto;
  padding: 18px 14px 44px;
  box-sizing: border-box;
  flex: 1;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.heading {
  font-size: clamp(24px, 4vw, 34px);
  font-weight: 800;
  line-height: 1.24;
  letter-spacing: -0.01em;
}

.title {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
  color: #15342b;
}

.muted {
  color: #4f665d;
  font-size: 14px;
  line-height: 1.65;
}

.panel {
  box-sizing: border-box;
  min-width: 0;
  padding: 20px;
  border: 1px solid rgba(25, 68, 54, 0.1);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 12px 30px -18px rgba(15, 59, 49, 0.18), 0 2px 6px rgba(15, 59, 49, 0.04);
}

.hero {
  position: relative;
  overflow: hidden;
  padding: 26px 22px;
  color: #ffffff;
  border-radius: 20px;
  background: linear-gradient(135deg, #0d362d 0%, #165143 56%, #1f6b57 100%);
  border: 1px solid rgba(230, 207, 152, 0.24);
  box-shadow: 0 18px 36px -18px rgba(13, 54, 45, 0.55);
}

.hero::after {
  content: "";
  position: absolute;
  right: -60px;
  top: -60px;
  width: 210px;
  height: 210px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(232, 208, 148, 0.22) 0%, transparent 70%);
  pointer-events: none;
}

.hero .muted {
  color: #d9e8e1;
}

.hero-kicker {
  color: #ebd69d;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  color: #43584f;
  background: #edf2ee;
  border: 1px solid #dce5de;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.badge.good {
  background: #dff3e8;
  border-color: #b7dfc8;
  color: #13543e;
}

.badge.warning {
  background: #fbf0dc;
  border-color: #ecd1a2;
  color: #7d4c17;
}

.badge.info {
  background: #e8f1f7;
  border-color: #c8dceb;
  color: #205275;
}

.btn {
  box-sizing: border-box;
  width: 100%;
  min-height: 46px;
  padding: 0 18px;
  margin: 0;
  border: 1px solid transparent;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  line-height: 44px;
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
}

.btn::after {
  border: none;
}

.btn-primary {
  color: #ffffff;
  background: linear-gradient(135deg, #14634e 0%, #0e4a3a 100%);
  box-shadow: 0 8px 18px -8px rgba(20, 99, 78, 0.55);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 22px -8px rgba(20, 99, 78, 0.62);
}

.btn-secondary {
  color: #164b3d;
  background: #f2f7f4;
  border-color: #cde0d5;
}

.btn-secondary:hover {
  background: #e6f0ea;
}

.btn[disabled] {
  opacity: 0.65;
  cursor: not-allowed;
  transform: none;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #1f3c33;
}

.input {
  box-sizing: border-box;
  width: 100%;
  min-height: 46px;
  padding: 0 14px;
  border: 1px solid #b5c8bd;
  border-radius: 11px;
  background: #fcfdfc;
  font-weight: 400;
  font-size: 16px;
  color: #162b25;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.error {
  color: #9e3529;
  font-size: 14px;
  line-height: 1.6;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fdf2f0;
  border: 1px solid #f0cbc5;
}

.demo-note {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #5b4920;
  font-size: 13px;
  line-height: 1.5;
  padding: 11px 14px;
  border-radius: 12px;
  border: 1px solid #ead8aa;
  border-left: 4px solid #c9a557;
  background: linear-gradient(90deg, #fcf6e6 0%, #f7f4eb 100%);
}

.pc-footer {
  display: none;
}

.btn:focus-visible,
.input:focus-within {
  outline: 2px solid #2b7b63;
  outline-offset: 2px;
}

@media (min-width: 720px) {
  uni-page-head,
  .uni-page-head,
  uni-tabbar,
  .uni-tabbar,
  .uni-placeholder {
    display: none !important;
  }

  :root,
  page,
  uni-page-body {
    --window-top: 0px !important;
    --window-bottom: 0px !important;
  }

  .shell {
    max-width: 1200px;
    padding: 26px 24px 52px;
  }

  .panel {
    padding: 22px;
  }

  .hero {
    padding: 30px 32px;
    border-radius: 22px;
  }

  .pc-footer {
    display: block;
    max-width: 1200px;
    width: 100%;
    margin: 0 auto;
    padding: 0 24px 28px;
    box-sizing: border-box;
    text-align: center;
    font-size: 12px;
    color: #6b8077;
  }
}
</style>
