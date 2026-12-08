import { VoiceLanguage } from '../types/cricket';

class VoiceCommentator {
  private enabled = true;
  private language: VoiceLanguage = 'en';

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public setLanguage(language: VoiceLanguage): void {
    this.language = language;
  }

  public stop(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }

  private pickVoice(voices: SpeechSynthesisVoice[]): { voice?: SpeechSynthesisVoice; hasNativeUrdu: boolean } {
    if (this.language === 'ur') {
      const urVoice = voices.find((v) => /^ur\b/i.test(v.lang));
      if (urVoice) return { voice: urVoice, hasNativeUrdu: true };
      const hiVoice = voices.find((v) => /^hi\b/i.test(v.lang));
      if (hiVoice) return { voice: hiVoice, hasNativeUrdu: true };
    }
    const enVoice =
      voices.find((v) => v.lang.startsWith('en') && /natural|google|microsoft/i.test(v.name)) ??
      voices.find((v) => v.lang.startsWith('en'));
    return { voice: enVoice, hasNativeUrdu: false };
  }

  public speak(text: string, urduText?: string): void {
    if (!this.enabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const { voice, hasNativeUrdu } = this.pickVoice(voices);

      const spoken =
        this.language === 'ur'
          ? hasNativeUrdu && urduText
            ? urduText
            : text
          : text;

      const utterance = new SpeechSynthesisUtterance(spoken);
      utterance.rate = this.language === 'ur' ? 1.0 : 1.08;
      utterance.pitch = 1.02;
      utterance.volume = 0.96;

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = this.language === 'ur' ? 'ur-PK' : 'en-US';
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Offline / restricted device fallback
    }
  }

  public previewLanguage(lang: VoiceLanguage): void {
    const prevEnabled = this.enabled;
    const prevLang = this.language;
    this.enabled = true;
    this.language = lang;

    if (lang === 'ur') {
      this.speak(
        'Chaar runs! Chhay runs! Ek run! Player run out ho gaya!',
        '۴ رنز! ۶ رنز! ۱ رن! کھلاڑی رن آؤٹ ہو گیا!'
      );
    } else {
      this.speak('Four runs! Six runs! One run! Run out!');
    }

    this.enabled = prevEnabled;
    this.language = prevLang;
  }

  public announceOutcome(opts: {
    runs: number;
    isWicket: boolean;
    dismissalType?: string;
    isSix?: boolean;
    isFour?: boolean;
    isWide?: boolean;
    isNoBall?: boolean;
    batterName?: string;
  }): void {
    if (!this.enabled) return;

    if (opts.isWicket) {
      if (opts.dismissalType === 'RUN OUT') {
        if (this.language === 'ur') {
          this.speak('Run out! Khiladi out ho gaya!', 'رن آؤٹ! کھلاڑی آؤٹ ہو گیا!');
        } else {
          this.speak('Run out! Direct throw and the batter is out!');
        }
        return;
      }
      if (this.language === 'ur') {
        const roman =
          opts.dismissalType === 'CAUGHT'
            ? 'Catch out! Khiladi out ho gaya!'
            : opts.dismissalType === 'BOWLED'
            ? 'Clean bowled! Khiladi out ho gaya!'
            : 'Player out ho gaya!';
        const script =
          opts.dismissalType === 'CAUGHT'
            ? 'کیچ آؤٹ! کھلاڑی آؤٹ ہو گیا!'
            : opts.dismissalType === 'BOWLED'
            ? 'کلین بولڈ! کھلاڑی آؤٹ ہو گیا!'
            : 'کھلاڑی آؤٹ ہو گیا!';
        this.speak(roman, script);
      } else {
        const how =
          opts.dismissalType === 'CAUGHT'
            ? 'Caught out!'
            : opts.dismissalType === 'BOWLED'
            ? 'Clean bowled!'
            : 'He is out!';
        this.speak(`Player is out! ${how}`);
      }
      return;
    }

    if (opts.isSix) {
      if (this.language === 'ur') {
        this.speak('6 runs! Zabardast chhakka!', '۶ رنز! زبردست چھکا!');
      } else {
        this.speak('Six runs! Massive hit over the boundary rope!');
      }
      return;
    }

    if (opts.isFour) {
      if (this.language === 'ur') {
        this.speak('4 runs! Shandaar chauka!', '۴ رنز! شاندار چوکا!');
      } else {
        this.speak('Four runs! Cracking boundary shot!');
      }
      return;
    }

    if (opts.isWide) {
      if (this.language === 'ur') {
        this.speak('Wide ball! Ek extra run!', 'وائیڈ بال! ایک اضافی رن!');
      } else {
        this.speak('Wide ball! One extra run.');
      }
      return;
    }

    if (opts.isNoBall) {
      if (this.language === 'ur') {
        this.speak('No ball! Free hit!', 'نو بال! فری ہٹ!');
      } else {
        this.speak('No ball! Free hit coming up.');
      }
      return;
    }

    if (opts.runs === 3) {
      if (this.language === 'ur') {
        this.speak('3 runs! Tez bhage dono khiladi!', '۳ رنز! شاندار دوڑ!');
      } else {
        this.speak('Three runs! Great running between the wickets.');
      }
    } else if (opts.runs === 2) {
      if (this.language === 'ur') {
        this.speak('2 runs! Do runs mukammal!', '۲ رنز! دو رنز مکمل!');
      } else {
        this.speak('Two runs! Both batters sprint across.');
      }
    } else if (opts.runs === 1) {
      if (this.language === 'ur') {
        this.speak('1 run! Ek run!', '۱ رن! ایک رن!');
      } else {
        this.speak('One run!');
      }
    } else {
      if (this.language === 'ur') {
        this.speak('Koi run nahi! Dot ball!', 'کوئی رن نہیں! ڈاٹ بال!');
      } else {
        this.speak('Dot ball! No run.');
      }
    }
  }
}

export const voiceCommentator = new VoiceCommentator();
