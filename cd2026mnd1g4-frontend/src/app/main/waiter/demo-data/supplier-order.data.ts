import { DemoSupplierOrder } from './demo-data.models';

export const DEMO_SUPPLIER_ORDERS: DemoSupplierOrder[] = [
  {
    "id": "supplier-order-001",
    "supplier_id": "supplier-afonte",
    "store_id": "store-main",
    "ordered_day_offset": 0,
    "expected_day_offset": 0,
    "status": "Enviado",
    "lines": [
      {
        "product_id": "dessert-cheesecake",
        "quantity": 12,
        "unit_cost_cents": 160
      },
      {
        "product_id": "dessert-brownie",
        "quantity": 19,
        "unit_cost_cents": 112
      }
    ]
  },
  {
    "id": "supplier-order-002",
    "supplier_id": "supplier-lacteos",
    "store_id": "store-main",
    "ordered_day_offset": 1,
    "expected_day_offset": 0,
    "status": "Recibido",
    "lines": [
      {
        "product_id": "food-ham-toast",
        "quantity": 23,
        "unit_cost_cents": 190
      },
      {
        "product_id": "coffee-cortado",
        "quantity": 7,
        "unit_cost_cents": 38
      }
    ]
  },
  {
    "id": "supplier-order-003",
    "supplier_id": "supplier-afonte",
    "store_id": "store-outage",
    "ordered_day_offset": 2,
    "expected_day_offset": 1,
    "status": "Incidencia",
    "lines": [
      {
        "product_id": "pastry-homemade-sponge",
        "quantity": 21,
        "unit_cost_cents": 75
      },
      {
        "product_id": "pastry-chocolate-muffin",
        "quantity": 20,
        "unit_cost_cents": 99
      }
    ]
  },
  {
    "id": "supplier-order-004",
    "supplier_id": "supplier-menaje",
    "store_id": "store-main",
    "ordered_day_offset": 3,
    "expected_day_offset": 2,
    "status": "Enviado",
    "lines": [
      {
        "product_id": "food-quiche",
        "quantity": 10,
        "unit_cost_cents": 205
      },
      {
        "product_id": "drink-iced-tea",
        "quantity": 18,
        "unit_cost_cents": 82
      }
    ]
  },
  {
    "id": "supplier-order-005",
    "supplier_id": "supplier-afonte",
    "store_id": "store-outage",
    "ordered_day_offset": 4,
    "expected_day_offset": 3,
    "status": "Recibido",
    "lines": [
      {
        "product_id": "dessert-brownie",
        "quantity": 6,
        "unit_cost_cents": 112
      },
      {
        "product_id": "pastry-homemade-sponge",
        "quantity": 20,
        "unit_cost_cents": 90
      }
    ]
  },
  {
    "id": "supplier-order-006",
    "supplier_id": "supplier-lacteos",
    "store_id": "store-outage",
    "ordered_day_offset": 6,
    "expected_day_offset": 5,
    "status": "Enviado",
    "lines": [
      {
        "product_id": "drink-iced-coffee",
        "quantity": 9,
        "unit_cost_cents": 78
      },
      {
        "product_id": "food-ham-toast",
        "quantity": 16,
        "unit_cost_cents": 190
      }
    ]
  },
  {
    "id": "supplier-order-007",
    "supplier_id": "supplier-afonte",
    "store_id": "store-main",
    "ordered_day_offset": 8,
    "expected_day_offset": 7,
    "status": "Recibido",
    "lines": [
      {
        "product_id": "pastry-chocolate-muffin",
        "quantity": 20,
        "unit_cost_cents": 99
      },
      {
        "product_id": "pastry-grandmother-cake",
        "quantity": 14,
        "unit_cost_cents": 120
      }
    ]
  },
  {
    "id": "supplier-order-008",
    "supplier_id": "supplier-menaje",
    "store_id": "store-outage",
    "ordered_day_offset": 10,
    "expected_day_offset": 9,
    "status": "Recibido",
    "lines": [
      {
        "product_id": "drink-iced-tea",
        "quantity": 6,
        "unit_cost_cents": 82
      },
      {
        "product_id": "drink-lemonade",
        "quantity": 23,
        "unit_cost_cents": 95
      }
    ]
  }
];
