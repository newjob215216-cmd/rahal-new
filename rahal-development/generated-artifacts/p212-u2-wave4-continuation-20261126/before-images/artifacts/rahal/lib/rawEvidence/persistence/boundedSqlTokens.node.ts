import { insist } from './model.ts';
export interface ByteText {readonly length:number;byte(n:number):number}
const ws=(c:number)=>c>=9&&c<=13||c===32||c===160||c===0x1680||c>=0x2000&&c<=0x200a
  ||c===0x2028||c===0x2029||c===0x202f||c===0x205f||c===0x3000||c===0xfeff;
const alpha=(c:number)=>c>=65&&c<=90||c>=97&&c<=122||c===95;
const digit=(c:number)=>c>=48&&c<=57;
/** Conservative streaming equivalent of catalogSqlTokens; no token array. */
class Tokens {
  at=0;start=0;end=0;
  readonly b:ByteText;
  constructor(b:ByteText){this.b=b;}
  cp(at:number){const a=this.b.byte(at);if(a<128)return a;
    const n=a<224?2:a<240?3:4;let v=a&((1<<(7-n))-1);
    for(let i=1;i<n;i++)v=(v<<6)|(this.b.byte(at+i)&63);return v;
  }
  step(at:number){const a=this.b.byte(at);return a<128?1:a<224?2:a<240?3:4;}
  raw():boolean {
    const b=this.b;
    while(this.at<b.length){
      let i=this.at,c=b.byte(i);
      if(ws(this.cp(i))){this.at+=this.step(i);continue;}
      if(c===45&&i+1<b.length&&b.byte(i+1)===45){while(i<b.length&&b.byte(i)!==13&&b.byte(i)!==10)i++;this.at=i;continue;}
      if(c===47&&i+1<b.length&&b.byte(i+1)===42){
        let end=i+2;while(end+1<b.length&&!(b.byte(end)===42&&b.byte(end+1)===47))end++;
        if(end+1<b.length){this.at=end+2;continue;}
      }
      this.start=i;
      if(c===39||c===34||c===96||c===91){
        const close=c===91?93:c;let found=false;i++;
        while(i<b.length){if(b.byte(i++)===close){if(c!==91&&i<b.length&&b.byte(i)===close){i++;continue;}found=true;break;}}
        insist(found,'A23_SQL_UNCLOSED');
      }else if(alpha(c)){do{i++;}while(i<b.length&&(alpha(b.byte(i))||digit(b.byte(i))));}
      else if(digit(c)){do{i++;}while(i<b.length&&digit(b.byte(i)));}
      else if(i+1<b.length&&((c===60&&(b.byte(i+1)===62||b.byte(i+1)===61))||
        ((c===33||c===62)&&b.byte(i+1)===61)||(c===124&&b.byte(i+1)===124)))i+=2;
      else i+=this.step(i);
      this.end=i;this.at=i;return true;
    }return false;
  }
  next(){
    if(!this.raw())return false;
    if(this.end-this.start===1&&this.b.byte(this.start)===59){
      const start=this.start,end=this.end,at=this.at;
      if(!this.raw())return false;this.start=start;this.end=end;this.at=at;
    }return true;
  }
}
export function sameStreamingSql(a:ByteText,b:ByteText):boolean {
  const x=new Tokens(a),y=new Tokens(b);
  for(;;){
    const ax=x.next(),by=y.next();if(ax!==by)return false;if(!ax)return true;
    if(x.end-x.start!==y.end-y.start)return false;
    for(let i=0;i<x.end-x.start;i++)if(a.byte(x.start+i)!==b.byte(y.start+i))return false;
  }
}
