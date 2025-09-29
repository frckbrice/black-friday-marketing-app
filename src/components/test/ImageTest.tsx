'use client';

import Image from 'next/image';

export function ImageTest() {
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Image Test</h2>
      
      {/* Test fallback banner image */}
      <div className="relative h-48 w-full">
        <Image
          src="/en/images/lemougoubannerimage.jpeg"
          alt="Test banner"
          fill
          className="object-cover"
          priority={true}
          onLoad={() => console.log('✅ Fallback banner image loaded')}
          onError={() => console.log('❌ Fallback banner image failed')}
        />
      </div>

      {/* Test logo image */}
      <div className="relative h-16 w-16">
        <Image
          src="/fr/icons/lottery_logo.jpeg"
          alt="Test logo"
          fill
          className="object-cover"
          priority={true}
          onLoad={() => console.log('✅ Logo image loaded')}
          onError={() => console.log('❌ Logo image failed')}
        />
      </div>

      {/* Test with mock shop data */}
      <div className="relative h-48 w-full">
        <Image
          src="/en/images/iphone15promax.webp"
          alt="Test shop banner"
          fill
          className="object-cover"
          priority={true}
          onLoad={() => console.log('✅ Mock shop banner loaded')}
          onError={() => console.log('❌ Mock shop banner failed')}
        />
      </div>
    </div>
  );
}
