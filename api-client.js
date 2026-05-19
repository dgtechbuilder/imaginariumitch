var BASE_URL = (function() {
  var h = location.hostname
  if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3000'
  return 'https://imaginariumitch.onrender.com'
})()

async function apiPost(path, body) {
  try {
    var res = await fetch(BASE_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return null
    return res.json()
  } catch (_) {
    return null
  }
}

async function apiGet(path) {
  try {
    var res = await fetch(BASE_URL + path)
    if (!res.ok) return null
    return res.json()
  } catch (_) {
    return null
  }
}

window.ImaginariumAPI = { post: apiPost, get: apiGet, BASE_URL: BASE_URL }
