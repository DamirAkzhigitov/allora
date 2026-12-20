import page from './index.html?raw';

export default {
    fetch() {
        return new Response(page, {
            headers: {
                'content-type': 'text/html;charset=UTF-8',
                'cache-control': 'no-store',
                'x-robots-tag': 'noindex, nofollow'
            }
        });
    }
};
