<script>
export default {}
</script>

<style>
:root {
  color: #192e28;
  background: #f2f5f1;
  font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
  font-size: 16px;
}
page { background: #f2f5f1; min-height: 100%; }
.shell { max-width: 620px; margin: 0 auto; padding: 24px 18px 44px; }
.stack { display: flex; flex-direction: column; gap: 14px; }
.heading { font-size: clamp(26px, 5vw, 34px); font-weight: 700; line-height: 1.25; }
.title { font-size: 18px; font-weight: 700; line-height: 1.4; }
.muted { color: #4f625a; font-size: 14px; line-height: 1.65; }
.panel { padding: 18px; border: 1px solid #dce5dc; border-radius: 14px; background: #fff; }
.hero { padding: 25px 20px; color: #fff; border-radius: 16px; background: #1c4d42; }
.hero .muted { color: #d9e8e1; }
.hero-kicker { color: #d9e8e1; font-size: 13px; letter-spacing: .08em; }
.row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.badge { display: inline-block; padding: 4px 10px; color: #43584f; background: #eef2ee; border-radius: 999px; font-size: 13px; }
.badge.good { background: #ddf0e6; color: #175640; }
.badge.warning { background: #f9ebd8; color: #76471c; }
.btn { box-sizing: border-box; width: 100%; min-height: 46px; padding: 0 14px; margin: 0; border: 1px solid transparent; border-radius: 9px; font-size: 15px; font-weight: 600; line-height: 44px; }
.btn::after { border: none; }
.btn-primary { color: #fff; background: #14634e; }
.btn-secondary { color: #174e40; background: #f2f7f3; border-color: #d8e5dc; }
.btn[disabled] { opacity: .68; }
.field { display: flex; flex-direction: column; gap: 7px; font-size: 14px; font-weight: 600; }
.input { box-sizing: border-box; min-height: 46px; padding: 0 12px; border: 1px solid #aabdb2; border-radius: 8px; background: #fbfcfa; font-weight: 400; font-size: 16px; }
.error { color: #963c30; font-size: 14px; line-height: 1.6; }
.demo-note { color: #4b6055; font-size: 13px; padding: 9px 12px; border-left: 3px solid #8da99b; background: #e9efe9; }
.btn:focus-visible, .input:focus-within { outline: 2px solid #397f68; outline-offset: 2px; }
</style>
