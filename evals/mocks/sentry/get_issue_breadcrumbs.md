Breadcrumbs del evento 7f3a9c21d0b84e6f (mas antiguo primero):
  08:39:51 http   GET /api/cart/811 -> 200
  08:39:58 query  SELECT price FROM plan_prices WHERE plan='premium' AND region='ES' -> 0 filas
  08:40:02 http   POST /api/checkout/coupon (code=PREMIUM10) -> 200
  08:40:03 http   POST /api/checkout/confirm -> 500
