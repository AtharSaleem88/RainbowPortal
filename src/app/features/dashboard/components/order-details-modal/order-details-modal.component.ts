import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { RainbowOrder } from '../../../orders/data';

@Component({
  selector: 'app-dashboard-order-details-modal',
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule, RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './order-details-modal.component.html',
  styleUrl: './order-details-modal.component.scss',
})
export class OrderDetailsModalComponent implements OnInit {
  activeModal = inject(NgbActiveModal);

  @Input() order!: RainbowOrder;

  editableEta = '';
  editableTrackingId = '';
  copied = false;

  ngOnInit(): void {
    if (this.order) {
      this.editableEta = this.order.deliveryEta || '';
      this.editableTrackingId = this.order.trackingId || '';
    }
  }

  togglePaymentType(): void {
    if (!this.order) return;
    if (this.order.paymentType === 'COD') {
      this.order.paymentType = 'CAOD';
      this.order.paymentChannel = 'Card on Delivery';
    } else {
      this.order.paymentType = 'COD';
      this.order.paymentChannel = 'Cash on Delivery';
    }
  }

  copyOrderData(): void {
    if (!this.order) return;
    const summary = {
      orderId: this.order.id,
      uniqueCode: this.order.uniqueCode,
      status: this.order.status,
      branch: this.order.branch,
      customer: this.order.customer.name,
      phone: this.order.customer.phone,
      address: this.order.customer.deliveryAddress,
      paymentType: this.order.paymentType,
      totalAmount: this.order.totalAmount,
      items: this.order.items.map((i) => ({
        itemId: i.itemId,
        name: i.name,
        qty: i.orderedQty,
        totalPrice: i.totalPrice,
      })),
    };
    const text = JSON.stringify(summary, null, 2);
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    this.copied = true;
    setTimeout(() => {
      this.copied = false;
    }, 1800);
  }
}
