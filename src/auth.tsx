import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { categories } from './data';
import { Btn, Logo, H1, H2, Muted, Row, Header, Chip, Badge } from './ui';

export const session: { role: 'customer' | 'artisan'; name: string; contact: string } = { role: 'customer', name: 'Tola Kareem', contact: '0803 123 4567' };

const pad = { padding: 20 };

export const Input = ({ label, placeholder, value, onChangeText, secure, keyboardType, prefix }: any) => {
  const [show, setShow] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>{label}</Text>
      <Row style={{ borderWidth: 1.5, borderColor: colors.border, backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 12 }}>
        {prefix && <Text style={{ color: colors.navy, fontWeight: '700', marginRight: 8 }}>{prefix}</Text>}
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9CA3AF"
          secureTextEntry={secure && !show} keyboardType={keyboardType} autoCapitalize="none"
          style={{ flex: 1, paddingVertical: 13, color: colors.navy, fontSize: 15, outlineStyle: 'none' } as any} />
        {secure && <Text onPress={() => setShow(!show)} style={{ color: colors.blue, fontWeight: '700', fontSize: 12 }}>{show ? 'HIDE' : 'SHOW'}</Text>}
      </Row>
    </View>
  );
};

const RoleToggle = ({ role, onChange }: { role: string; onChange: (r: 'customer' | 'artisan') => void }) => (
  <Row style={{ backgroundColor: '#E5E7EB', borderRadius: radius.md, padding: 4, marginBottom: 18 }}>
    {(['customer', 'artisan'] as const).map(r => (
      <TouchableOpacity key={r} onPress={() => onChange(r)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.md - 4, alignItems: 'center', backgroundColor: role === r ? '#fff' : 'transparent' }}>
        <Text style={{ fontWeight: '800', color: role === r ? colors.navy : colors.muted }}>{r === 'customer' ? '🏠 I need a service' : '🛠️ I provide services'}</Text>
      </TouchableOpacity>
    ))}
  </Row>
);

export function Splash({ nav }: { nav: Nav }) {
  useEffect(() => { const t = setTimeout(() => nav.reset('onboarding'), 1800); return () => clearTimeout(t); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <Logo width={300} />
    </View>
  );
}

const slides = [
  { icon: '🔍', title: 'Find trusted artisans nearby', text: 'Search carpenters, plumbers, electricians and more serving your area in Ibadan.' },
  { icon: '📝', title: 'Post a job, compare quotes', text: 'Describe the work, add photos and receive clear quotations from verified artisans.' },
  { icon: '✅', title: 'Track it until it\'s done', text: 'Chat in-app, follow progress, pay safely and rate the artisan when the job is finished.' },
];

export function Onboarding({ nav }: { nav: Nav }) {
  const [i, setI] = useState(0);
  const s = slides[i];
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Row style={{ justifyContent: 'flex-end', padding: 16 }}><Text onPress={() => nav.reset('welcome')} style={{ color: colors.muted, fontWeight: '700' }}>Skip</Text></Row>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <View style={{ width: 200, height: 200, borderRadius: 100, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 28 }}>
          <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: i === 1 ? '#DCFCE7' : '#DBEAFE', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 64 }}>{s.icon}</Text></View>
        </View>
        <H1 style={{ textAlign: 'center' }}>{s.title}</H1>
        <Muted style={{ textAlign: 'center', marginTop: 10, fontSize: 15, lineHeight: 22 }}>{s.text}</Muted>
        <Row style={{ marginTop: 24 }}>{slides.map((_, k) => <View key={k} style={{ width: k === i ? 24 : 8, height: 8, borderRadius: 4, marginHorizontal: 3, backgroundColor: k === i ? colors.green : colors.border }} />)}</Row>
      </View>
      <View style={{ padding: 20 }}>
        <Btn title={i === slides.length - 1 ? 'Get started' : 'Next'} onPress={() => (i === slides.length - 1 ? nav.reset('welcome') : setI(i + 1))} />
      </View>
    </View>
  );
}

export function Welcome({ nav }: { nav: Nav }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.navy }}>
      <View style={{ position: 'absolute', top: -80, right: -60, width: 240, height: 240, borderRadius: 120, backgroundColor: colors.blue, opacity: 0.35 }} />
      <View style={{ position: 'absolute', top: 120, left: -90, width: 200, height: 200, borderRadius: 100, backgroundColor: colors.green, opacity: 0.25 }} />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 14 }}><Logo width={250} /></View>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 28 }}>Home services,{'\n'}done right.</Text>
        <Text style={{ color: '#CBD5E1', textAlign: 'center', marginTop: 8 }}>Trusted artisans in Ibadan, one tap away.</Text>
      </View>
      <View style={{ padding: 20 }}>
        <Btn title="Create account" onPress={() => nav.push('signup')} />
        <Btn title="Log in" kind="outline" style={{ marginTop: 12, backgroundColor: '#fff' }} onPress={() => nav.push('login')} />
        <Muted style={{ textAlign: 'center', marginTop: 14, color: '#94A3B8' }}>By continuing you agree to our Terms and Privacy Notice</Muted>
      </View>
    </View>
  );
}

export function Signup({ nav }: { nav: Nav }) {
  const [role, setRole] = useState<'customer' | 'artisan'>(session.role);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [agree, setAgree] = useState(false);
  const ok = name && phone.length >= 10 && pw.length >= 6 && agree;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Create account" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <RoleToggle role={role} onChange={setRole} />
        <Input label="Full name" placeholder="e.g. Tola Kareem" value={name} onChangeText={setName} />
        <Input label="Phone number" placeholder="803 123 4567" prefix="🇳🇬 +234" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <Input label="Email (optional)" placeholder="you@example.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input label="Password" placeholder="At least 6 characters" secure value={pw} onChangeText={setPw} />
        <TouchableOpacity onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', marginBottom: 18 }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: agree ? colors.green : colors.border, backgroundColor: agree ? colors.green : '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>{agree && <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text>}</View>
          <Text style={{ flex: 1, color: colors.muted, fontSize: 13 }}>I agree to the <Text style={{ color: colors.blue, fontWeight: '700' }}>Terms of Service</Text> and <Text style={{ color: colors.blue, fontWeight: '700' }}>Privacy Notice</Text></Text>
        </TouchableOpacity>
        <Btn title="Create account" style={{ opacity: ok ? 1 : 0.45 }} onPress={() => { if (ok) { session.role = role; session.name = name; session.contact = '+234 ' + phone; nav.push('otp'); } }} />
        {role === 'artisan' && <Muted style={{ marginTop: 10, textAlign: 'center' }}>Artisan accounts are reviewed before activation.</Muted>}
        <Row style={{ justifyContent: 'center', marginTop: 18 }}><Muted>Already have an account? </Muted><Text onPress={() => nav.push('login')} style={{ color: colors.green, fontWeight: '800' }}>Log in</Text></Row>
      </ScrollView>
    </View>
  );
}

export function Login({ nav }: { nav: Nav }) {
  const [role, setRole] = useState<'customer' | 'artisan'>(session.role);
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Log in" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <View style={{ alignItems: 'center', marginBottom: 14 }}><Logo width={200} /></View>
        <H1>Welcome back 👋</H1><Muted style={{ marginBottom: 16 }}>Log in to continue.</Muted>
        <RoleToggle role={role} onChange={setRole} />
        <Input label="Phone or email" placeholder="803 123 4567 or you@example.com" value={id} onChangeText={setId} />
        <Input label="Password" placeholder="Your password" secure value={pw} onChangeText={setPw} />
        <Text onPress={() => nav.push('forgot')} style={{ color: colors.blue, fontWeight: '700', textAlign: 'right', marginBottom: 16 }}>Forgot password?</Text>
        <Btn title="Log in" onPress={() => { session.role = role; nav.reset(role === 'customer' ? 'customerTabs' : 'artisanTabs'); }} />
        <Row style={{ marginVertical: 16 }}><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /><Muted style={{ marginHorizontal: 10 }}>or</Muted><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /></Row>
        <Btn title="Continue with a one-time code (OTP)" kind="outline" onPress={() => nav.push('otp')} />
        <Row style={{ justifyContent: 'center', marginTop: 18 }}><Muted>New to handygo? </Muted><Text onPress={() => nav.push('signup')} style={{ color: colors.green, fontWeight: '800' }}>Create account</Text></Row>
        <Muted style={{ textAlign: 'center', marginTop: 14 }}>Demo: any details will log you in.</Muted>
      </ScrollView>
    </View>
  );
}

export function Forgot({ nav }: { nav: Nav }) {
  const [sent, setSent] = useState(false);
  const [v, setV] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Reset password" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <Muted style={{ marginBottom: 16, fontSize: 14 }}>Enter your phone or email and we'll send you a code to reset your password.</Muted>
        <Input label="Phone or email" placeholder="803 123 4567" value={v} onChangeText={setV} />
        {sent ? <View style={{ backgroundColor: '#DCFCE7', padding: 12, borderRadius: radius.md, marginBottom: 14 }}><Text style={{ color: colors.greenDark, fontWeight: '700' }}>✓ Code sent. Check your messages.</Text></View> : null}
        <Btn title={sent ? 'Back to log in' : 'Send reset code'} onPress={() => (sent ? nav.reset('login') : setSent(true))} />
      </ScrollView>
    </View>
  );
}

export function Otp({ nav }: { nav: Nav }) {
  const [code, setCode] = useState('');
  const [secs, setSecs] = useState(30);
  const ref = useRef<any>(null);
  useEffect(() => { const t = setInterval(() => setSecs(s => (s > 0 ? s - 1 : 0)), 1000); return () => clearInterval(t); }, []);
  const next = () => nav.reset(session.role === 'customer' ? 'location' : 'artisanOnboard');
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Verify your number" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ ...pad, alignItems: 'center' }}>
        <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', marginVertical: 14 }}><Text style={{ fontSize: 42 }}>📲</Text></View>
        <H2>Enter the 6-digit code</H2>
        <Muted style={{ textAlign: 'center', marginTop: 6 }}>We sent a code to {session.contact}</Muted>
        <TouchableOpacity activeOpacity={1} onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', marginVertical: 22 }}>
          {[0, 1, 2, 3, 4, 5].map(k => (
            <View key={k} style={{ width: 44, height: 54, marginHorizontal: 4, borderRadius: radius.md, borderWidth: 2, borderColor: code.length === k ? colors.green : colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.navy }}>{code[k] || ''}</Text>
            </View>
          ))}
        </TouchableOpacity>
        <TextInput ref={ref} value={code} onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoFocus style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }} />
        <View style={{ alignSelf: 'stretch' }}><Btn title="Verify" style={{ opacity: code.length === 6 ? 1 : 0.45 }} onPress={() => code.length === 6 && next()} /></View>
        <Muted style={{ marginTop: 16 }}>{secs > 0 ? `Resend code in 0:${String(secs).padStart(2, '0')}` : ''}</Muted>
        {secs === 0 && <Text onPress={() => setSecs(30)} style={{ color: colors.green, fontWeight: '800' }}>Resend code</Text>}
        <Text onPress={() => { setCode('123456'); }} style={{ color: colors.blue, marginTop: 14, fontSize: 12 }}>Demo: tap to autofill a code</Text>
      </ScrollView>
    </View>
  );
}

export function LocationPermission({ nav }: { nav: Nav }) {
  const [manual, setManual] = useState(false);
  const [addr, setAddr] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ ...pad, alignItems: 'center', paddingTop: 40 }}>
        <View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 70 }}>📍</Text></View>
        <H1 style={{ marginTop: 22, textAlign: 'center' }}>Where do you need help?</H1>
        <Muted style={{ textAlign: 'center', marginTop: 8, fontSize: 14, lineHeight: 21 }}>We use your location to show artisans who serve your area. Your exact address is only shared with the artisan you choose.</Muted>
        <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
          <Btn title="Use current location" onPress={() => nav.reset('customerTabs')} />
          <Btn title="Enter location manually" kind="outline" style={{ marginTop: 10 }} onPress={() => setManual(!manual)} />
          {manual && <View style={{ marginTop: 14 }}><Input label="Neighbourhood or address" placeholder="e.g. Bodija, Ibadan" value={addr} onChangeText={setAddr} />
            <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>{['Bodija', 'Ring Road', 'Agodi', 'Challenge', 'Iyaganku'].map(a => <Chip key={a} label={a} onPress={() => setAddr(a)} />)}</Row>
            <Btn title="Confirm location" onPress={() => nav.reset('customerTabs')} /></View>}
        </View>
      </ScrollView>
    </View>
  );
}

export function ArtisanOnboard({ nav }: { nav: Nav }) {
  const [step, setStep] = useState(0);
  const [cats, setCats] = useState<string[]>(['carpentry']);
  const [areas, setAreas] = useState<string[]>(['Bodija']);
  const [days, setDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [skills, setSkills] = useState('');
  const [yrs, setYrs] = useState('');
  const [agree, setAgree] = useState(false);
  const toggle = (l: string[], set: (v: string[]) => void, v: string) => set(l.includes(v) ? l.filter(x => x !== v) : [...l, v]);
  const titles = ['Your services', 'Experience', 'Work samples', 'Coverage & hours', 'Review & submit'];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`Set up profile (${step + 1}/5)`} onBack={step > 0 ? () => setStep(step - 1) : undefined} />
      <Row style={{ padding: 16, paddingBottom: 0 }}>{titles.map((t, i) => <View key={t} style={{ flex: 1, height: 4, marginRight: 4, borderRadius: 2, backgroundColor: i <= step ? colors.green : colors.border }} />)}</Row>
      <ScrollView contentContainerStyle={pad}>
        <H2 style={{ marginBottom: 12 }}>{titles[step]}</H2>
        {step === 0 && (<>
          <Muted style={{ marginBottom: 10 }}>Choose your primary and any secondary services.</Muted>
          <Row style={{ flexWrap: 'wrap' }}>{categories.map(c => <Chip key={c.id} label={`${c.icon} ${c.name}`} active={cats.includes(c.id)} onPress={() => toggle(cats, setCats, c.id)} />)}</Row>
        </>)}
        {step === 1 && (<>
          <Input label="Years of experience" placeholder="e.g. 8" keyboardType="number-pad" value={yrs} onChangeText={setYrs} />
          <Input label="Skills & services you offer" placeholder="e.g. Cabinets, doors, roofing" value={skills} onChangeText={setSkills} />
        </>)}
        {step === 2 && (<>
          <Muted style={{ marginBottom: 10 }}>Add photos of previous work. Customers rely on these to choose you.</Muted>
          <Row style={{ flexWrap: 'wrap' }}>{['📷', '📷', '+', '+', '+', '+'].map((e, i) => <View key={i} style={{ width: '30%', aspectRatio: 1, marginRight: '3%', marginBottom: 10, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.blue, backgroundColor: i < 2 ? '#E0E7FF' : '#fff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26 }}>{e}</Text></View>)}</Row>
          <Btn title="Upload trade certificate (optional)" kind="outline" small />
        </>)}
        {step === 3 && (<>
          <Muted style={{ marginBottom: 8 }}>Areas you serve</Muted>
          <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>{['Bodija', 'Ring Road', 'Agodi', 'Challenge', 'Iyaganku', 'Mokola', 'Dugbe'].map(a => <Chip key={a} label={a} active={areas.includes(a)} onPress={() => toggle(areas, setAreas, a)} />)}</Row>
          <Muted style={{ marginBottom: 8 }}>Working days</Muted>
          <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <Chip key={d} label={d} active={days.includes(d)} onPress={() => toggle(days, setDays, d)} />)}</Row>
          <Muted>Hours: 8:00 AM – 6:00 PM</Muted>
        </>)}
        {step === 4 && (<>
          <View style={{ backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 }}>
            <Text style={{ color: colors.navy, fontWeight: '800' }}>{session.name}</Text>
            <Muted>{cats.map(c => categories.find(x => x.id === c)?.name).join(', ')}</Muted>
            <Muted>Serves: {areas.join(', ') || '—'}</Muted>
          </View>
          <View style={{ backgroundColor: '#F0FDF4', borderRadius: radius.md, borderWidth: 1, borderColor: colors.green, padding: 12, marginBottom: 12 }}>
            <Text style={{ color: colors.greenDark, fontWeight: '800' }}>Commission: 10%</Text>
            <Muted>Handygo keeps 10% of each completed, paid job. You'll always see this before sending a quote.</Muted>
          </View>
          <TouchableOpacity onPress={() => setAgree(!agree)} style={{ flexDirection: 'row' }}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: agree ? colors.green : colors.border, backgroundColor: agree ? colors.green : '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>{agree && <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text>}</View>
            <Text style={{ flex: 1, color: colors.muted, fontSize: 13 }}>I accept the artisan terms, commission policy and code of conduct.</Text>
          </TouchableOpacity>
        </>)}
        <Btn title={step === 4 ? 'Submit for review' : 'Continue'} style={{ marginTop: 18, opacity: step === 4 && !agree ? 0.45 : 1 }}
          onPress={() => { if (step < 4) setStep(step + 1); else if (agree) nav.reset('pending'); }} />
      </ScrollView>
    </View>
  );
}

export function Pending({ nav }: { nav: Nav }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 56 }}>⏳</Text></View>
        <H1 style={{ marginTop: 20, textAlign: 'center' }}>Profile submitted</H1>
        <Muted style={{ textAlign: 'center', marginTop: 8, fontSize: 14, lineHeight: 21 }}>Our team is reviewing your profile. You'll get a notification as soon as your account is activated and you can start receiving requests.</Muted>
        <View style={{ marginTop: 14 }}><Badge text="STATUS: PENDING REVIEW" color={colors.warn} /></View>
      </View>
      <Btn title="Preview my dashboard" style={{ marginTop: 28 }} onPress={() => nav.reset('artisanTabs')} />
      <Muted style={{ textAlign: 'center', marginTop: 10 }}>Demo shortcut. Real accounts wait for admin approval.</Muted>
    </View>
  );
}

