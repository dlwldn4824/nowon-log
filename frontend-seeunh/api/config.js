// 브라우저에 공개해도 되는 값만 내려줌 (네이버 지도 Client ID는 도메인 제한이 걸린 공개 키)
export default function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=300')
  res.status(200).json({ naverMapId: process.env.NAVER_MAP_CLIENT_ID || null })
}
