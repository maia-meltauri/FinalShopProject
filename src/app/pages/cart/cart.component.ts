import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { CartItem } from '../../models/cart.model';
import { OrderItem } from '../../models/order.model';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  isLoading = true;
  errorMessage = '';
  orderPlaced = false;

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.isLoading = true;
    this.cartService.getCartItems().subscribe({
      next: (items) => {
        this.cartItems = items;
        this.isLoading = false;
      },
      error: (error: Error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
      }
    });
  }

  get totalPrice(): number {
    return this.cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  get totalItems(): number {
    return this.cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }

  incrementQuantity(item: CartItem): void {
    this.cartService.updateQuantity(item.id, item.quantity + 1).subscribe({
      next: () => this.loadCart(),
      error: (error: Error) => this.errorMessage = error.message
    });
  }

  decrementQuantity(item: CartItem): void {
    if (item.quantity > 1) {
      this.cartService.updateQuantity(item.id, item.quantity - 1).subscribe({
        next: () => this.loadCart(),
        error: (error: Error) => this.errorMessage = error.message
      });
    }
  }

  removeItem(item: CartItem): void {
    this.cartService.removeFromCart(item.id).subscribe({
      next: () => this.loadCart(),
      error: (error: Error) => this.errorMessage = error.message
    });
  }

  placeOrder(): void {
    const user = this.authService.currentUser;
    if (!user || this.cartItems.length === 0) return;

    const orderItems: OrderItem[] = this.cartItems.map(item => ({
      productId: item.productId,
      productName: item.productName,
      price: item.price,
      quantity: item.quantity
    }));

    this.orderService.createOrder({
      userId: user.id,
      items: orderItems,
      totalPrice: this.totalPrice,
      status: 'pending',
      createdAt: new Date().toISOString()
    }).subscribe({
      next: () => {
        this.cartService.clearCart().subscribe({
          next: () => {
            this.orderPlaced = true;
            this.cartItems = [];
          },
          error: (error: Error) => this.errorMessage = error.message
        });
      },
      error: (error: Error) => this.errorMessage = error.message
    });
  }
}
