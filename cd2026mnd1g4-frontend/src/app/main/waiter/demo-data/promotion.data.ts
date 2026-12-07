import { DemoPromotion } from './demo-data.models';

export const DEMO_PROMOTIONS: DemoPromotion[] = [
  {
    "id": "promo-pastry-two-for-one",
    "distributor_id": "distributor-siboney",
    "name": "Bollería 2x1",
    "description": "Cada dos unidades de bollería, una gratis.",
    "kind": "twoForOne",
    "product_id": "pastry-croissant",
    "discount_percent": null,
    "active": true
  },
  {
    "id": "promo-napolitana-20",
    "distributor_id": "distributor-siboney",
    "name": "−20 % napolitanas",
    "description": "Descuento en cada napolitana de chocolate.",
    "kind": "percentage",
    "product_id": "pastry-chocolate-napolitana",
    "discount_percent": 20,
    "active": true
  },
  {
    "id": "promo-order-15",
    "distributor_id": "distributor-siboney",
    "name": "−15 % en todo el pedido",
    "description": "Descuento del 15 % sobre el importe del pedido.",
    "kind": "orderPercentage",
    "product_id": null,
    "discount_percent": 15,
    "active": true
  }
];
