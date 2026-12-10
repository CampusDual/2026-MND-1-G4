import { DemoSupplier } from './demo-data.models';

export const DEMO_SUPPLIERS: DemoSupplier[] = [
  {
    "id": "supplier-ferreiro",
    "distributor_id": "distributor-siboney",
    "name": "Panadería Ferreiro",
    "supply_type": "bakery",
    "delivery_schedule": "Diario",
    "product_ids": [
      "pastry-croissant",
      "pastry-chocolate-napolitana",
      "pastry-madeleine"
    ],
    "active": true
  },
  {
    "id": "supplier-afonte",
    "distributor_id": "distributor-siboney",
    "name": "Obrador A Fonte",
    "supply_type": "bakery",
    "delivery_schedule": "Diario",
    "product_ids": [
      "pastry-chocolate-muffin",
      "pastry-homemade-sponge",
      "pastry-grandmother-cake",
      "dessert-cheesecake",
      "dessert-brownie",
      "dessert-custard",
      "dessert-rice-pudding"
    ],
    "active": true
  },
  {
    "id": "supplier-lacteos",
    "distributor_id": "distributor-siboney",
    "name": "Lácteos Brétema",
    "supply_type": "dairy",
    "delivery_schedule": "Martes y viernes",
    "product_ids": [
      "coffee-solo",
      "coffee-milk",
      "coffee-cappuccino",
      "coffee-double",
      "coffee-cortado",
      "drink-orange-juice",
      "drink-iced-coffee",
      "food-ham-toast",
      "food-cheese-sandwich"
    ],
    "active": true
  },
  {
    "id": "supplier-menaje",
    "distributor_id": "distributor-siboney",
    "name": "Suministros Lúa",
    "supply_type": "equipment",
    "delivery_schedule": "Semanal, jueves",
    "product_ids": [
      "drink-water",
      "drink-lemonade",
      "drink-iced-tea",
      "food-tomato-toast",
      "food-avocado-toast",
      "food-quiche"
    ],
    "active": true
  }
];
