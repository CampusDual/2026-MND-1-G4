import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DEMO_PROMOTIONS } from '../waiter/demo-data/promotion.data';
import { Promotion, PromotionTarget } from '../waiter/models/waiter.models';

/** Comparte el catálogo de promociones entre la gestión y la vista del mesero. */
@Injectable({ providedIn: 'root' })
export class PromotionService {
  private readonly promotionsSubject: BehaviorSubject<Promotion[]> =
    new BehaviorSubject<Promotion[]>(DEMO_PROMOTIONS.map((promotion) => {
      if (promotion.kind === 'twoForOne') {
        if (!promotion.product_id) {
          throw new Error(`La promoción ${promotion.id} necesita un producto.`);
        }
        return this.createInitialPromotion(promotion, 'twoForOne', 'product', promotion.product_id, null);
      }
      if (promotion.kind === 'percentage') {
        if (!promotion.product_id || promotion.discount_percent === null) {
          throw new Error(`La promoción ${promotion.id} tiene datos incompletos.`);
        }
        return this.createInitialPromotion(
          promotion,
          'percentage',
          'product',
          promotion.product_id,
          promotion.discount_percent
        );
      }
      if (promotion.discount_percent === null) {
        throw new Error(`La promoción ${promotion.id} necesita un descuento.`);
      }
      return this.createInitialPromotion(
        promotion,
        'orderPercentage',
        'order',
        null,
        promotion.discount_percent
      );
    }));

  readonly promotions$: Observable<Promotion[]> = this.promotionsSubject.asObservable();

  getPromotions(): Promotion[] {
    return this.promotionsSubject.value.map((promotion: Promotion) => this.copyPromotion(promotion));
  }

  getPromotion(id: string): Promotion | undefined {
    const promotion: Promotion | undefined = this.promotionsSubject.value.find(
      (candidate: Promotion) => candidate.id === id
    );
    return promotion ? this.copyPromotion(promotion) : undefined;
  }

  createPromotion(promotion: Omit<Promotion, 'id'>): Promotion {
    this.validatePromotion(promotion);
    const created: Promotion = {
      ...promotion,
      id: `promotion-${Date.now()}-${this.promotionsSubject.value.length + 1}`,
      storeIds: [...promotion.storeIds]
    };
    this.promotionsSubject.next([
      ...this.promotionsSubject.value,
      created
    ]);
    return this.copyPromotion(created);
  }

  setActive(id: string, active: boolean): void {
    const promotions: Promotion[] = this.promotionsSubject.value;
    if (!promotions.some((promotion: Promotion) => promotion.id === id)) {
      throw new Error(`No se encuentra la promoción ${id}.`);
    }
    this.promotionsSubject.next(promotions.map((promotion: Promotion) =>
      promotion.id === id ? { ...promotion, active } : this.copyPromotion(promotion)
    ));
  }

  getAvailablePromotions(storeId: string, now: Date = new Date()): Promotion[] {
    return this.promotionsSubject.value
      .filter((promotion: Promotion) => this.isAvailable(promotion, storeId, now))
      .map((promotion: Promotion) => this.copyPromotion(promotion));
  }

  isAvailable(promotion: Promotion, storeId: string, now: Date = new Date()): boolean {
    if (!promotion.active || (promotion.storeIds.length > 0 && !promotion.storeIds.includes(storeId))) {
      return false;
    }
    const date: string = this.dateKey(now);
    if (
      (promotion.startDate && date < promotion.startDate)
      || (promotion.endDate && date > promotion.endDate)
    ) {
      return false;
    }
    if (!promotion.startTime || !promotion.endTime) {
      return true;
    }
    const time: string = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    return promotion.startTime <= promotion.endTime
      ? time >= promotion.startTime && time <= promotion.endTime
      : time >= promotion.startTime || time <= promotion.endTime;
  }

  private createInitialPromotion(
    source: typeof DEMO_PROMOTIONS[number],
    kind: Promotion['kind'],
    target: PromotionTarget,
    productId: string | null,
    discountPercent: number | null
  ): Promotion {
    return {
      id: source.id,
      name: source.name,
      description: source.description,
      kind,
      target,
      productId,
      category: null,
      discountPercent,
      storeIds: [],
      startDate: null,
      endDate: null,
      startTime: null,
      endTime: null,
      origin: 'template',
      active: source.active
    };
  }

  private validatePromotion(promotion: Omit<Promotion, 'id'>): void {
    if (!promotion.name.trim() || promotion.storeIds.length === 0) {
      throw new Error('La promoción necesita un nombre y al menos un local.');
    }
    if (!promotion.startDate || !promotion.endDate) {
      throw new Error('La promoción necesita fechas de inicio y fin.');
    }
    if (promotion.endDate < promotion.startDate) {
      throw new Error('La fecha de fin no puede ser anterior a la de inicio.');
    }
    if (
      (promotion.kind === 'percentage' || promotion.target === 'order')
      && (promotion.discountPercent === null || promotion.discountPercent < 5 || promotion.discountPercent > 50)
    ) {
      throw new Error('El descuento debe estar entre el 5 % y el 50 %.');
    }
    if ((promotion.startTime && !promotion.endTime) || (!promotion.startTime && promotion.endTime)) {
      throw new Error('Indica las horas de inicio y fin de la franja, o deja ambas vacías.');
    }
    if (promotion.target === 'product' && !promotion.productId) {
      throw new Error('Selecciona el producto de la promoción.');
    }
    if (promotion.target === 'category' && !promotion.category) {
      throw new Error('Selecciona la categoría de la promoción.');
    }
    if (promotion.kind === 'freeProduct' && promotion.target !== 'product') {
      throw new Error('El producto gratis debe estar asociado a un producto concreto.');
    }
    if (promotion.kind === 'twoForOne' && promotion.target === 'order') {
      throw new Error('El 2x1 necesita un producto o categoría.');
    }

  }

  private copyPromotion(promotion: Promotion): Promotion {
    return { ...promotion, storeIds: [...promotion.storeIds] };
  }

  private dateKey(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
