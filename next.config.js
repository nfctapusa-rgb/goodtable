module.exports = { async rewrites(){ return [{ source: '/demo/artos', destination: '/demo/artos/index.html' }]; }, typescript: { ignoreBuildErrors: true }, eslint: { ignoreDuringBuilds: true } };
