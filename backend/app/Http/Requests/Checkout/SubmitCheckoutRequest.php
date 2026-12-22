<?php

declare(strict_types=1);

namespace App\Http\Requests\Checkout;

use Illuminate\Foundation\Http\FormRequest;

class SubmitCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'min:2', 'max:50'],
            'last_name' => ['required', 'string', 'min:2', 'max:50'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'min:4', 'max:30'],
            'address' => ['required', 'string', 'min:5', 'max:255'],
            'city' => ['required', 'string', 'min:2', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'country' => ['required', 'string', 'size:2'],
            'postcode' => ['nullable', 'string', 'max:20'],
            'company' => ['nullable', 'string', 'max:100'],
            'order_notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['required', 'in:bank_transfer'],
            'terms' => ['required', 'accepted'],
            'payment_slip' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
            'billing_same' => ['sometimes', 'boolean'],
            'billing_first_name' => ['required_if:billing_same,false', 'string', 'max:50'],
            'billing_last_name' => ['required_if:billing_same,false', 'string', 'max:50'],
            'billing_address' => ['required_if:billing_same,false', 'string', 'max:255'],
            'billing_city' => ['required_if:billing_same,false', 'string', 'max:100'],
            'billing_state' => ['nullable', 'string', 'max:100'],
            'billing_country' => ['required_if:billing_same,false', 'string', 'size:2'],
            'billing_postcode' => ['nullable', 'string', 'max:20'],
            'billing_phone' => ['nullable', 'string', 'max:30'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->boolean('billing_same')) {
            $this->merge([
                'billing_first_name' => $this->input('first_name'),
                'billing_last_name' => $this->input('last_name'),
                'billing_address' => $this->input('address'),
                'billing_city' => $this->input('city'),
                'billing_state' => $this->input('state'),
                'billing_country' => $this->input('country'),
                'billing_postcode' => $this->input('postcode'),
                'billing_phone' => $this->input('phone'),
            ]);
        }
    }
}
