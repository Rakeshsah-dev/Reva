const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createSplashVectorResources, writeSplashVectorResources} = require('../../plugins/splash-vector-resources');
const projectRoot = path.resolve(__dirname, '../..');
const variants = [
  {id: 'White', color: '#FFFFFFFF'},
  {id: 'Tomato', color: '#FFFF6347'},
  {id: 'Gray', color: '#FF9E9E9E'},
  {id: 'Blue', color: '#FF2196F3'},
  {id: 'Lavender', color: '#FFB2A4D4'},
];

test('every launcher colour keeps the Reva bitmap splash mark', () => {
  const files = createSplashVectorResources(null, variants);
  assert.match(files['drawable/vega_bootsplash_background.xml'], /\?attr\/bootSplashLogo/);
  for (const {id} of variants) {
    const suffix = id.toLowerCase();
    assert.match(files[`drawable/bootsplash_logo_${suffix}.xml`], /@drawable\/bootsplash_logo/);
    assert.ok(files['values-v31/vega_splash.xml'].includes(`<item name="bootSplashLogo">@drawable/bootsplash_logo_${suffix}</item>`));
    assert.ok(files['values-v31/vega_splash.xml'].includes('<item name="android:windowSplashScreenAnimatedIcon">@drawable/bootsplash_logo</item>'));
  }
  assert.doesNotMatch(files['values-v31/vega_splash.xml'], /bootsplash_motion|bootsplash_animated/);
});

test('incremental generation removes stale vector animations and preserves BootSplash bitmap assets', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reva-splash-'));
  try {
    const bucket = path.join(root, 'drawable-mdpi');
    fs.mkdirSync(bucket);
    fs.writeFileSync(path.join(bucket, 'bootsplash_logo.png'), 'original');
    const drawable = path.join(root, 'drawable');
    fs.mkdirSync(drawable);
    fs.writeFileSync(path.join(drawable, 'bootsplash_motion_white.xml'), 'stale');
    const animatorDir = path.join(root, 'animator');
    fs.mkdirSync(animatorDir);
    fs.writeFileSync(path.join(animatorDir, 'bootsplash_ring.xml'), 'stale');
    fs.writeFileSync(path.join(animatorDir, 'other_animation.xml'), 'keep');
    writeSplashVectorResources(projectRoot, root, variants);
    const first = fs.readFileSync(path.join(root, 'drawable/bootsplash_logo_white.xml'), 'utf8');
    writeSplashVectorResources(projectRoot, root, variants);
    assert.equal(fs.readFileSync(path.join(bucket, 'bootsplash_logo.png'), 'utf8'), 'original');
    assert.equal(fs.readFileSync(path.join(root, 'drawable/bootsplash_logo_white.xml'), 'utf8'), first);
    assert.equal(fs.existsSync(path.join(drawable, 'bootsplash_motion_white.xml')), false);
    assert.equal(fs.existsSync(path.join(animatorDir, 'bootsplash_ring.xml')), false);
    assert.equal(fs.readFileSync(path.join(animatorDir, 'other_animation.xml'), 'utf8'), 'keep');
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
