import { TranslatePipe } from '../../i18n/translate.pipe';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, timeout, TimeoutError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth-service/auth-service';

@Component({
  imports: [TranslatePipe, ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  router = inject(Router);
  auth = inject(AuthService);

  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  userform: FormGroup = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
  });

  get email() {
    return this.userform.get('email');
  }

  get password() {
    return this.userform.get('password');
  }

  onLogin() {
    if (this.submitting()) return;
    this.errorMessage.set('');

    if (this.userform.invalid) {
      this.userform.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.auth
      .login(this.userform.value)
      .pipe(
        timeout(75_000),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess && response.result) {
            this.auth.saveSession(response.result.token, response.result.role);

            this.router.navigateByUrl(
              response.result.role === 'Admin' ? '/layout/dashboard' : '/layout/menu',
            );
          } else {
            this.errorMessage.set(this.getReadableError(response.errors));
          }
        },

        error: (error) => {
          this.errorMessage.set(this.getLoginErrorMessage(error));
        },
      });
  }

  getReadableError(errors?: string[]): string {
    const error = (Array.isArray(errors) ? errors : []).find(
      (item) => item && item.trim() !== '' && item.trim() !== '-',
    );

    if (!error) {
      return 'Unable to log in. Please check your credentials and try again.';
    }

    const message = error.toLowerCase();

    if (
      message.includes('password') ||
      message.includes('invalid credentials') ||
      message.includes('invalid email') ||
      message.includes('user not found') ||
      message.includes('incorrect')
    ) {
      return 'Incorrect email or password. Please check your credentials.';
    }

    if (
      message.includes('email') &&
      (message.includes('not found') || message.includes('does not exist'))
    ) {
      return 'No account was found with this email address.';
    }

    return 'Unable to log in. Please check your credentials and try again.';
  }

  private getLoginErrorMessage(error: HttpErrorResponse | TimeoutError): string {
    if (error instanceof TimeoutError) {
      return 'The server took too long to respond. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Unable to connect to the server. Please try again later.';

      case 423:
        return 'Your account has been temporarily locked after 5 failed login attempts. Please try again in 10 minutes.';

      case 401:
        return 'Incorrect email or password. Please check your credentials.';

      case 400:
        return this.getReadableError(error.error?.errors);

      default:
        if (error.status >= 500) {
          return 'Something went wrong on the server. Please try again later.';
        }

        return 'Login failed. Please try again.';
    }
  }

  onSignup() {
    this.router.navigateByUrl('/signup');
  }
}
