// The public build never contacts the private inference service.
const Live = {
  enabled: () => false,
  waiting: () => false,
  cancel() {},
  clip() {},
  refresh() {},
  init() {
    const label = document.getElementById('aiStatus')
    label.disabled = true
    label.removeAttribute('aria-haspopup')
    label.textContent = '기본 연습 · 공개 체험판'
  }
}
