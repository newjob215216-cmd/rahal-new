/* SHA-256 streaming primitive, FIPS 180-4. No linked crypto/SQLite library. */
#include <stdint.h>
#include <string.h>
typedef struct{uint32_t h[8];uint64_t bytes;unsigned used;unsigned char b[64];} A24Sha;
static uint32_t rr(uint32_t a,unsigned n){return(a>>n)|(a<<(32-n));}
static void a24block(A24Sha*s,const unsigned char*b){
  static const uint32_t k[64]={
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2};
  uint32_t w[64],a=s->h[0],c=s->h[2],d=s->h[3],e=s->h[4],f=s->h[5],g=s->h[6],h=s->h[7],bb=s->h[1];
  for(unsigned n=0;n<16;n++)w[n]=(uint32_t)b[n*4]<<24|(uint32_t)b[n*4+1]<<16|(uint32_t)b[n*4+2]<<8|b[n*4+3];
  for(unsigned n=16;n<64;n++)w[n]=w[n-16]+(rr(w[n-15],7)^rr(w[n-15],18)^(w[n-15]>>3))+w[n-7]+(rr(w[n-2],17)^rr(w[n-2],19)^(w[n-2]>>10));
  for(unsigned n=0;n<64;n++){uint32_t t=h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+k[n]+w[n];
    uint32_t u=(rr(a,2)^rr(a,13)^rr(a,22))+((a&bb)^(a&c)^(bb&c));h=g;g=f;f=e;e=d+t;d=c;c=bb;bb=a;a=t+u;}
  s->h[0]+=a;s->h[1]+=bb;s->h[2]+=c;s->h[3]+=d;s->h[4]+=e;s->h[5]+=f;s->h[6]+=g;s->h[7]+=h;
}
static void a24sha_init(A24Sha*s){memset(s,0,sizeof(*s));uint32_t h[8]={0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19};memcpy(s->h,h,sizeof(h));}
static void a24sha_update(A24Sha*s,const unsigned char*b,size_t n){
  s->bytes+=n;while(n){unsigned take=64-s->used;if(take>n)take=(unsigned)n;memcpy(s->b+s->used,b,take);s->used+=take;b+=take;n-=take;
    if(s->used==64){a24block(s,s->b);s->used=0;}}
}
static void a24sha_final(A24Sha*s,char*out){
  uint64_t bits=s->bytes*8;s->b[s->used++]=128;
  if(s->used>56){memset(s->b+s->used,0,64-s->used);a24block(s,s->b);s->used=0;}
  memset(s->b+s->used,0,56-s->used);for(unsigned n=0;n<8;n++)s->b[63-n]=(unsigned char)(bits>>(n*8));
  a24block(s,s->b);static const char x[]="0123456789abcdef";
  for(unsigned n=0;n<32;n++){unsigned byte=(s->h[n/4]>>(24-(n%4)*8))&255;out[n*2]=x[byte>>4];out[n*2+1]=x[byte&15];}out[64]=0;
}
