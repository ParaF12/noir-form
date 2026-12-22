<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Laravel</title>

    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

    <style>
        *, *::before, *::after {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            border: 0;
        }

        body {
            font-family: 'Figtree', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: linear-gradient(180deg, #ffffff 0%, #f9fafb 100%);
            min-height: 100vh;
        }

        .header {
            padding: 1rem 2rem;
            display: flex;
            justify-content: flex-end;
            gap: 1rem;
        }

        .header a {
            color: #6b7280;
            text-decoration: none;
            font-size: 0.875rem;
            font-weight: 500;
        }

        .header a:hover {
            color: #111827;
        }

        .main {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 4rem 2rem;
            text-align: center;
        }

        .logo {
            margin-bottom: 2rem;
        }

        .title {
            font-size: 2.5rem;
            font-weight: 600;
            color: #111827;
            margin-bottom: 0.5rem;
        }

        .version {
            color: #9ca3af;
            font-size: 0.875rem;
            margin-bottom: 3rem;
        }

        .links {
            display: flex;
            gap: 2rem;
            flex-wrap: wrap;
            justify-content: center;
        }

        .links a {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            color: #6b7280;
            text-decoration: none;
            font-weight: 500;
            font-size: 0.9375rem;
        }

        .links a:hover {
            color: #111827;
        }
    </style>
</head>
<body>
    <div class="header">
        @if (Route::has('login'))
            <a href="{{ route('login') }}">Log in</a>
            @if (Route::has('register'))
                <a href="{{ route('register') }}">Register</a>
            @endif
        @endif
    </div>

    <div class="main">
        <div class="logo">
            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M23.642 5.43a.364.364 0 0 1 .014.1v6.174a.26.26 0 0 1-.116.22l-2.758 1.674a.27.27 0 0 1-.268 0L12 9.63l-8.514 3.968a.27.27 0 0 1-.268 0L.46 11.924a.26.26 0 0 1-.116-.22V5.53c0-.034.005-.068.014-.1l1.135 1.962a.51.51 0 0 0 .175.184l8.402 4.988c.134.08.302.08.436 0l8.402-4.988a.51.51 0 0 0 .175-.184L23.642 5.43Z" fill="#F05340"/>
                <path d="M23.642 5.43a.364.364 0 0 0-.186-.316l-1.41-.793a.796.796 0 0 0-.786 0L12.28 8.765a.789.789 0 0 1-.784 0L2.673 4.32a.796.796 0 0 0-.786 0L.477 5.114a.36.36 0 0 0-.186.316L1.14 6.298c.097.163.271.258.453.258h.002c.179 0 .354-.093.45-.25l.296-.51 8.448 5.016c.133.079.3.079.434 0l8.448-5.015.295.509c.097.162.272.258.452.258h.002c.182 0 .356-.095.453-.259L23.642 5.43Z" fill="#F05340"/>
                <path d="m23.642 5.43.003.007a.3.3 0 0 1 .007.023c.006.028.01.057.01.087v6.174a.26.26 0 0 1-.116.22l-1.59.964v-5.58c0-.073-.014-.144-.041-.209L23.642 5.43Z" fill="#FF2D20"/>
                <path d="m23.028 6.093 1.616.905a.26.26 0 0 1 .003.447l-10.364 5.94a.789.789 0 0 1-.784 0L2.5 7.446a.263.263 0 0 1-.002-.447l1.62-.906 8.064 4.62c.133.077.3.077.434 0l8.046-4.62Z" fill="#F05340"/>
                <path d="M11.358 23.28c.17.098.395.098.566 0l2.386-1.383-2.668-1.544-2.667 1.544 2.383 1.383Z" fill="#F05340"/>
                <path d="M11.358 23.28c.17.098.395.098.566 0l2.386-1.383c.078-.045.128-.128.128-.218v-2.828L9.28 18.85v2.828c0 .09.05.173.128.218l1.95 1.184Z" fill="#FF2D20"/>
                <path d="M.536 11.945v5.63c0 .072.014.143.04.208l.146.257c.097.168.27.268.452.268h.002c.18 0 .354-.1.45-.258l8.448-5.015v-2.93L2.74 12.223l-2.074-1.19a.27.27 0 0 0-.13.23v.682Z" fill="#F05340"/>
                <path d="M.345 11.706c.096-.163.27-.263.451-.263h.003c.182 0 .356.1.453.262l8.448 14.63c.096.168.27.263.45.263h.003c.182 0 .357-.1.452-.263L22.613 5.31a.52.52 0 0 1 .453-.262h.003c.181 0 .356.1.451.263.095.164.095.361 0 .525L12.107 23.335a.781.781 0 0 1-.678.395h-.001a.78.78 0 0 1-.677-.395L.343 12.232a.589.589 0 0 1 .002-.526Z" fill="#F05340"/>
            </svg>
        </div>

        <div class="title">Laravel</div>
        <div class="version">v{{ Illuminate\Foundation\Application::VERSION }}</div>

        <div class="links">
            <a href="https://laravel.com/docs">Documentation</a>
            <a href="https://laracasts.com">Laracasts</a>
            <a href="https://laravel-news.com">News</a>
            <a href="https://laravel.com/blog">Blog</a>
        </div>
    </div>
</body>
</html>
