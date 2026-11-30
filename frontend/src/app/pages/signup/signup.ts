import { LanguageService } from '../../i18n/language';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, timeout, TimeoutError } from 'rxjs';
import { AuthService } from '../../services/auth-service/auth-service';

@Component({
  imports: [TranslatePipe, ReactiveFormsModule],
  selector: 'app-signup',
  styleUrl: './signup.css',
  templateUrl: './signup.html',
})
export class Signup {
  private readonly language = inject(LanguageService);
  private readonly auth = inject(AuthService);
  router = inject(Router);

  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  signupform: FormGroup = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Za-z])(?=.*[0-9]).{8,}$/),
    ]),
    checkbox: new FormControl(false, [Validators.requiredTrue]),
  });

  get email() {
    return this.signupform.get('email');
  }

  get password() {
    return this.signupform.get('password');
  }

  get checkbox() {
    return this.signupform.get('checkbox');
  }

  onSignup() {
    if (this.submitting()) return;
    this.errorMessage.set('');

    if (this.signupform.invalid) {
      this.signupform.markAllAsTouched();
      return;
    }

    const signupvalue = {
      email: this.email?.value,
      password: this.password?.value,
    };

    this.submitting.set(true);

    this.auth
      .signup(signupvalue)
      .pipe(
        timeout(75_000),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess && response.result) {
            alert(this.language.translate('Your account has been created successfully.'));
            this.router.navigateByUrl('/login');
          } else {
            this.errorMessage.set(this.getReadableError(response.errors, response.message));
          }
        },
        error: (error) => {
          this.errorMessage.set(this.getSignupErrorMessage(error));
        },
      });
  }

  getReadableError(errors?: string[], message?: string): string {
    const allErrors = [...(Array.isArray(errors) ? errors : []), message ?? '']
      .filter((error) => error && error.trim() && error.trim() !== '-')
      .join(' ')
      .toLowerCase();

    if (!allErrors) {
      return 'Unable to create your account. Please try again.';
    }

    if (
      allErrors.includes('already exists') ||
      allErrors.includes('already registered') ||
      allErrors.includes('duplicate') ||
      allErrors.includes('taken')
    ) {
      return 'An account with this email address already exists.';
    }

    if (allErrors.includes('email')) {
      return 'Please check your email address and try again.';
    }

    if (allErrors.includes('password')) {
      return 'Please choose a stronger password and try again.';
    }

    return 'Unable to create your account. Please check your information and try again.';
  }

  private getSignupErrorMessage(error: HttpErrorResponse | TimeoutError): string {
    if (error instanceof TimeoutError) {
      return 'The server took too long to respond. Please try again.';
    }

    if (error.status === 0) {
      return 'Unable to connect to the server. Please try again later.';
    }

    if (error.status >= 500) {
      return 'Something went wrong on the server. Please try again later.';
    }

    return this.getReadableError(error.error?.errors, error.error?.message);
  }

  onLogin() {
    this.router.navigateByUrl('/login');
  }
}
