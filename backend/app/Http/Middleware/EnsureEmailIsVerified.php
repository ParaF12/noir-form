<?php

namespace App\Http\Middleware;

use Illuminate\Auth\Middleware\EnsureEmailIsVerified as Middleware;
use Illuminate\Http\Request;

class EnsureEmailIsVerified extends Middleware
{
    protected function redirectTo(Request $request): ?string
    {
        if (! $request->user()) {
            return null;
        }

        if (! $request->user()?->hasVerifiedEmail()) {
            return null;
        }

        return null;
    }
}
