TypeError: unsupported operand type(s) for *: 'NoneType' and 'int'
Frames (mas reciente primero):
  app/checkout/discounts.py:88 in apply_coupon  [in_app]   total = base_price * coupon.multiplier
  app/checkout/service.py:141 in confirm_order  [in_app]   discounted = apply_coupon(cart, coupon)
  app/api/checkout.py:57 in post_confirm        [in_app]   order = service.confirm_order(request.cart_id)
  fastapi/routing.py:301 in app                 [no in_app]
Variables locales en apply_coupon: base_price=None, coupon.code='PREMIUM10'
