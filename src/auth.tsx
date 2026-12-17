import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiError, ApiUser, OtpPurpose, authApi } from './api/client';
import { pickAndUploadImage, resolveMediaUrl } from './api/media';
import {
  ApiCategory,
  ApiProfile,
  ApiServiceArea,
  profilesApi,
  taxonomyApi,
} from './api/profiles';
import { storage } from './api/storage';
import { Nav } from './nav';
import { colors, radius } from './theme';
import { Badge, Btn, Chip, H1, H2, Header, Logo, Muted, Row } from './ui';

export const session: {
  id: string;
  role: 'customer' | 'artisan';
  name: string;
  contact: string;
  email: string | null;
  photoUrl: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  verified: boolean;
  preferredAreaId: string | null;
  preferredAreaName: string | null;
  artisanStatus: string | null;
  artisanAvailable: boolean;
  artisanRejectionReason: string | null;
  artisanBio: string | null;
  artisanCategories: string[];
  artisanAreas: string[];
} = {
  id: '',
  role: 'customer',
  name: 'Tola Kareem',
  contact: '0803 123 4567',
  email: null,
  photoUrl: null,
  phoneVerified: false,
  emailVerified: false,
  verified: false,
  preferredAreaId: null,
  preferredAreaName: null,
  artisanStatus: null,
  artisanAvailable: false,
  artisanRejectionReason: null,
  artisanBio: null,
  artisanCategories: [],
  artisanAreas: [],
};

export function syncSession(user: ApiUser) {
  session.id = user.id;
  session.role = user.role === 'ARTISAN' ? 'artisan' : 'customer';
  session.name = user.fullName;
  session.contact = user.phone || user.email || '';
  session.email = user.email;
  if (user.photoUrl !== undefined) session.photoUrl = user.photoUrl ?? null;
  session.phoneVerified = Boolean(user.phoneVerifiedAt);
  session.emailVerified = Boolean(user.emailVerifiedAt);
  session.verified = Boolean(user.phoneVerifiedAt || user.emailVerifiedAt);
  if (user.artisan) {
    session.artisanStatus = user.artisan.status;
    session.artisanAvailable = user.artisan.available;
  }
}

export function syncProfile(profile: ApiProfile) {
  session.id = profile.id;
  session.role = profile.role === 'ARTISAN' ? 'artisan' : 'customer';
  session.name = profile.fullName;
  session.contact = profile.phone || profile.email || '';
  session.email = profile.email;
  session.photoUrl = profile.photoUrl ?? null;
  session.phoneVerified = Boolean(profile.phoneVerifiedAt);
  session.emailVerified = Boolean(profile.emailVerifiedAt);
  session.verified = Boolean(profile.phoneVerifiedAt || profile.emailVerifiedAt);
  session.preferredAreaId = profile.preferredArea?.id ?? null;
  session.preferredAreaName = profile.preferredArea?.name ?? null;
  if (profile.artisan) {
    session.artisanStatus = profile.artisan.status;
    session.artisanAvailable = profile.artisan.available;
    session.artisanRejectionReason = profile.artisan.rejectionReason ?? null;
    session.artisanBio = profile.artisan.bio;
    session.artisanCategories = profile.artisan.categories.map(c => c.name);
    session.artisanAreas = profile.artisan.areas.map(a => a.name);
  } else {
    session.artisanStatus = null;
    session.artisanAvailable = false;
    session.artisanRejectionReason = null;
    session.artisanCategories = [];
    session.artisanAreas = [];
  }
}

export async function hydrateProfile(): Promise<ApiProfile | null> {
  try {
    const profile = await profilesApi.getMe();
    syncProfile(profile);
    return profile;
  } catch {
    return null;
  }
}

export async function logoutSession() {
  await authApi.logout();
  session.id = '';
  session.photoUrl = null;
  session.phoneVerified = false;
  session.emailVerified = false;
  session.verified = false;
  session.preferredAreaId = null;
  session.preferredAreaName = null;
  session.artisanStatus = null;
  session.artisanAvailable = false;
  session.artisanRejectionReason = null;
  session.artisanCategories = [];
  session.artisanAreas = [];
}

const pad = { padding: 20 };

const ErrorBox = ({ message }: { message: string | null }) =>
  message ? (
    <View
      style={{
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FECACA',
        borderRadius: radius.md,
        padding: 12,
        marginBottom: 14,
      }}
    >
      <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 13 }}>
        ⚠ {message}
      </Text>
    </View>
  ) : null;

const errMsg = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : e instanceof Error
    ? e.message
    : 'Something went wrong. Please try again.';

export const Input = ({
  label,
  placeholder,
  value,
  onChangeText,
  secure,
  keyboardType,
  prefix,
}: any) => {
  const [show, setShow] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>
        {label}
      </Text>
      <Row
        style={{
          borderWidth: 1.5,
          borderColor: colors.border,
          backgroundColor: '#fff',
          borderRadius: radius.md,
          paddingHorizontal: 12,
        }}
      >
        {prefix && (
          <Text style={{ color: colors.navy, fontWeight: '700', marginRight: 8 }}>
            {prefix}
          </Text>
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={secure && !show}
          keyboardType={keyboardType}
          autoCapitalize="none"
          style={{
            flex: 1,
            paddingVertical: 13,
            color: colors.navy,
            fontSize: 15,
            outlineStyle: 'none',
          } as any}
        />
        {secure && (
          <Text
            onPress={() => setShow(!show)}
            style={{ color: colors.blue, fontWeight: '700', fontSize: 12 }}
          >
            {show ? 'HIDE' : 'SHOW'}
          </Text>
        )}
      </Row>
    </View>
  );
};

const RoleToggle = ({
  role,
  onChange,
}: {
  role: string;
  onChange: (r: 'customer' | 'artisan') => void;
}) => (
  <Row style={{ backgroundColor: '#E5E7EB', borderRadius: radius.md, padding: 4, marginBottom: 18 }}>
    {(['customer', 'artisan'] as const).map(r => (
      <TouchableOpacity
        key={r}
        onPress={() => onChange(r)}
        style={{
          flex: 1,
          paddingVertical: 10,
          borderRadius: radius.md - 4,
          alignItems: 'center',
          backgroundColor: role === r ? '#fff' : 'transparent',
        }}
      >
        <Text style={{ fontWeight: '800', color: role === r ? colors.navy : colors.muted }}>
          {r === 'customer' ? '🏠 I need a service' : '🛠️ I provide services'}
        </Text>
      </TouchableOpacity>
    ))}
  </Row>
);

export function Splash({ nav }: { nav: Nav }) {
  useEffect(() => {
    let alive = true;
    const minDelay = new Promise(resolve => setTimeout(resolve, 900));
    Promise.all([authApi.restoreSession(), minDelay]).then(async ([user]) => {
      if (!alive) return;
      if (user) {
        syncSession(user);
        await hydrateProfile();
        if (!alive) return;
        nav.reset(user.role === 'ARTISAN' ? 'artisanTabs' : 'customerTabs');
      } else {
        nav.reset('onboarding');
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <Logo width={300} />
      <ActivityIndicator color={colors.green} style={{ marginTop: 18 }} />
    </View>
  );
}

const slides = [
  { icon: '🔍', title: 'Find trusted artisans nearby', text: 'Search carpenters, plumbers, electricians and more serving your area in Ibadan.' },
  { icon: '📝', title: 'Post a job, compare quotes', text: 'Describe the work, add photos and receive clear quotations from verified artisans.' },
  { icon: '✅', title: "Track it until it's done", text: 'Chat in-app, follow progress, pay safely and rate the artisan when the job is finished.' },
];

export function Onboarding({ nav }: { nav: Nav }) {
  const [i, setI] = useState(0);
  const s = slides[i];
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Row style={{ justifyContent: 'flex-end', padding: 16 }}>
        <Text onPress={() => nav.reset('welcome')} style={{ color: colors.muted, fontWeight: '700' }}>
          Skip
        </Text>
      </Row>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <View style={{ width: 200, height: 200, borderRadius: 100, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 28 }}>
          <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: i === 1 ? '#DCFCE7' : '#DBEAFE', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 64 }}>{s.icon}</Text>
          </View>
        </View>
        <H1 style={{ textAlign: 'center' }}>{s.title}</H1>
        <Muted style={{ textAlign: 'center', marginTop: 10, fontSize: 15, lineHeight: 22 }}>{s.text}</Muted>
        <Row style={{ marginTop: 24 }}>
          {slides.map((_, k) => (
            <View
              key={k}
              style={{
                width: k === i ? 24 : 8,
                height: 8,
                borderRadius: 4,
                marginHorizontal: 3,
                backgroundColor: k === i ? colors.green : colors.border,
              }}
            />
          ))}
        </Row>
      </View>
      <View style={{ padding: 20 }}>
        <Btn
          title={i === slides.length - 1 ? 'Get started' : 'Next'}
          onPress={() => (i === slides.length - 1 ? nav.reset('welcome') : setI(i + 1))}
        />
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
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 14 }}>
          <Logo width={250} />
        </View>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 28 }}>
          Home services,{'\n'}done right.
        </Text>
        <Text style={{ color: '#CBD5E1', textAlign: 'center', marginTop: 8 }}>
          Trusted artisans in Ibadan, one tap away.
        </Text>
      </View>
      <View style={{ padding: 20 }}>
        <Btn title="Create account" onPress={() => nav.push('signup')} />
        <Btn
          title="Log in"
          kind="outline"
          style={{ marginTop: 12, backgroundColor: '#fff' }}
          onPress={() => nav.push('login')}
        />
        <Muted style={{ textAlign: 'center', marginTop: 14, color: '#94A3B8' }}>
          By continuing you agree to our Terms and Privacy Notice
        </Muted>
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ok = name.trim().length >= 2 && phone.replace(/\D/g, '').length >= 10 && pw.length >= 6 && agree && !loading;

  const submit = async () => {
    if (!ok) return;
    setError(null);
    setLoading(true);
    try {
      const payload = await authApi.register({
        fullName: name.trim(),
        phone: phone.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        password: pw,
        role: role === 'artisan' ? 'ARTISAN' : 'CUSTOMER',
      });
      syncSession(payload.user);

      const identifier = payload.user.phone || payload.user.email || phone.trim();
      const verifyPurpose: OtpPurpose = payload.user.phone
        ? 'PHONE_VERIFICATION'
        : 'EMAIL_VERIFICATION';
      const otpRes = await authApi.requestOtp({
        identifier,
        purpose: verifyPurpose,
      });

      nav.push('otp', {
        identifier,
        purpose: verifyPurpose,
        devCode: otpRes.devCode,
      });
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Create account" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <RoleToggle role={role} onChange={setRole} />
        <ErrorBox message={error} />
        <Input label="Full name" placeholder="e.g. Tola Kareem" value={name} onChangeText={setName} />
        <Input label="Phone number" placeholder="803 123 4567" prefix="🇳🇬 +234" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <Input label="Email (optional)" placeholder="you@example.com" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input label="Password" placeholder="At least 6 characters" secure value={pw} onChangeText={setPw} />
        <TouchableOpacity onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', marginBottom: 18 }}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              borderWidth: 2,
              borderColor: agree ? colors.green : colors.border,
              backgroundColor: agree ? colors.green : '#fff',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 10,
            }}
          >
            {agree && <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text>}
          </View>
          <Text style={{ flex: 1, color: colors.muted, fontSize: 13 }}>
            I agree to the <Text style={{ color: colors.blue, fontWeight: '700' }}>Terms of Service</Text> and{' '}
            <Text style={{ color: colors.blue, fontWeight: '700' }}>Privacy Notice</Text>
          </Text>
        </TouchableOpacity>
        <Btn
          title={loading ? 'Creating account…' : 'Create account'}
          style={{ opacity: ok ? 1 : 0.45 }}
          onPress={submit}
        />
        {role === 'artisan' && (
          <Muted style={{ marginTop: 10, textAlign: 'center' }}>
            Artisan accounts are reviewed before activation.
          </Muted>
        )}
        <Row style={{ justifyContent: 'center', marginTop: 18 }}>
          <Muted>Already have an account? </Muted>
          <Text onPress={() => nav.push('login')} style={{ color: colors.green, fontWeight: '800' }}>
            Log in
          </Text>
        </Row>
      </ScrollView>
    </View>
  );
}

export function Login({ nav }: { nav: Nav }) {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!id.trim() || !pw) {
      setError('Enter your phone or email and your password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const payload = await authApi.login({ identifier: id.trim(), password: pw });
      syncSession(payload.user);
      await hydrateProfile();
      nav.reset(payload.user.role === 'ARTISAN' ? 'artisanTabs' : 'customerTabs');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const loginWithOtp = async () => {
    if (!id.trim()) {
      setError('Enter your phone number or email first to receive a one-time code.');
      return;
    }
    setError(null);
    setOtpLoading(true);
    try {
      const res = await authApi.requestOtp({ identifier: id.trim(), purpose: 'LOGIN_OTP' });
      nav.push('otp', {
        identifier: id.trim(),
        purpose: 'LOGIN_OTP' as OtpPurpose,
        devCode: res.devCode,
      });
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Log in" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <View style={{ alignItems: 'center', marginBottom: 14 }}>
          <Logo width={200} />
        </View>
        <H1>Welcome back 👋</H1>
        <Muted style={{ marginBottom: 16 }}>Log in with your phone number or email.</Muted>
        <ErrorBox message={error} />
        <Input label="Phone or email" placeholder="0803 123 4567 or you@example.com" value={id} onChangeText={setId} />
        <Input label="Password" placeholder="Your password" secure value={pw} onChangeText={setPw} />
        <Text
          onPress={() => nav.push('forgot')}
          style={{ color: colors.blue, fontWeight: '700', textAlign: 'right', marginBottom: 16 }}
        >
          Forgot password?
        </Text>
        <Btn
          title={loading ? 'Logging in…' : 'Log in'}
          style={{ opacity: loading ? 0.6 : 1 }}
          onPress={submit}
        />
        <Row style={{ marginVertical: 16 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          <Muted style={{ marginHorizontal: 10 }}>or</Muted>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        </Row>
        <Btn
          title={otpLoading ? 'Sending code…' : 'Continue with a one-time code (OTP)'}
          kind="outline"
          onPress={loginWithOtp}
        />
        <Row style={{ justifyContent: 'center', marginTop: 18 }}>
          <Muted>New to handygo? </Muted>
          <Text onPress={() => nav.push('signup')} style={{ color: colors.green, fontWeight: '800' }}>
            Create account
          </Text>
        </Row>
      </ScrollView>
    </View>
  );
}

export function Forgot({ nav }: { nav: Nav }) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async () => {
    if (!identifier.trim()) {
      setError('Enter your phone number or email.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      setDevCode(res.devCode);
      setStep('reset');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const applyReset = async () => {
    if (code.trim().length !== 6 || newPassword.length < 6) {
      setError('Enter the 6-digit code and a new password (at least 6 characters).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authApi.resetPassword({
        identifier: identifier.trim(),
        code: code.trim(),
        newPassword,
      });
      setStep('done');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Reset password" onBack={nav.pop} />
      <ScrollView contentContainerStyle={pad}>
        <ErrorBox message={error} />
        {step === 'request' && (
          <>
            <Muted style={{ marginBottom: 16, fontSize: 14 }}>
              Enter your phone or email and we'll send a 6-digit code to reset your password.
            </Muted>
            <Input label="Phone or email" placeholder="0803 123 4567" value={identifier} onChangeText={setIdentifier} />
            <Btn title={loading ? 'Sending code…' : 'Send reset code'} onPress={sendCode} />
          </>
        )}

        {step === 'reset' && (
          <>
            <View style={{ backgroundColor: '#DCFCE7', padding: 12, borderRadius: radius.md, marginBottom: 14 }}>
              <Text style={{ color: colors.greenDark, fontWeight: '700' }}>
                ✓ If an account matches, a 6-digit reset code was sent.
              </Text>
              {devCode && (
                <Text
                  onPress={() => setCode(devCode)}
                  style={{ color: colors.blue, fontWeight: '700', marginTop: 4, fontSize: 12 }}
                >
                  Dev code: {devCode} (tap to fill)
                </Text>
              )}
            </View>
            <Input label="6-digit reset code" placeholder="123456" keyboardType="number-pad" value={code} onChangeText={setCode} />
            <Input label="New password" placeholder="At least 6 characters" secure value={newPassword} onChangeText={setNewPassword} />
            <Btn title={loading ? 'Updating…' : 'Update password'} onPress={applyReset} />
          </>
        )}

        {step === 'done' && (
          <>
            <View style={{ backgroundColor: '#DCFCE7', padding: 16, borderRadius: radius.md, marginBottom: 16 }}>
              <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 15 }}>
                ✓ Password updated
              </Text>
              <Muted style={{ marginTop: 4 }}>You can now log in with your new password.</Muted>
            </View>
            <Btn title="Back to log in" onPress={() => nav.reset('login')} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

export function Otp({
  nav,
  params,
}: {
  nav: Nav;
  params?: { identifier?: string; purpose?: OtpPurpose; devCode?: string };
}) {
  const identifier = params?.identifier || session.contact;
  const purpose: OtpPurpose =
    params?.purpose ||
    (identifier.includes('@') ? 'EMAIL_VERIFICATION' : 'PHONE_VERIFICATION');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>(params?.devCode);
  const [secs, setSecs] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<any>(null);

  useEffect(() => {
    const t = setInterval(() => setSecs(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const verify = async () => {
    if (code.length !== 6 || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({ identifier, code, purpose });
      syncSession(res.user);
      if (purpose === 'LOGIN_OTP') {
        nav.reset(res.user.role === 'ARTISAN' ? 'artisanTabs' : 'customerTabs');
      } else {
        nav.reset(res.user.role === 'ARTISAN' ? 'artisanOnboard' : 'location');
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      const res = await authApi.requestOtp({ identifier, purpose });
      setDevCode(res.devCode);
      setSecs(30);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Verify your account" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ ...pad, alignItems: 'center' }}>
        <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', marginVertical: 14 }}>
          <Text style={{ fontSize: 42 }}>📲</Text>
        </View>
        <H2>Enter the 6-digit code</H2>
        <Muted style={{ textAlign: 'center', marginTop: 6 }}>
          We sent a verification code to {identifier}
        </Muted>
        <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
          <ErrorBox message={error} />
        </View>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => ref.current?.focus()}
          style={{ flexDirection: 'row', marginVertical: 18 }}
        >
          {[0, 1, 2, 3, 4, 5].map(k => (
            <View
              key={k}
              style={{
                width: 44,
                height: 54,
                marginHorizontal: 4,
                borderRadius: radius.md,
                borderWidth: 2,
                borderColor: code.length === k ? colors.green : colors.border,
                backgroundColor: '#fff',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: '800', color: colors.navy }}>
                {code[k] || ''}
              </Text>
            </View>
          ))}
        </TouchableOpacity>
        <TextInput
          ref={ref}
          value={code}
          onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          autoFocus
          style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
        />
        <View style={{ alignSelf: 'stretch' }}>
          <Btn
            title={loading ? 'Verifying…' : 'Verify'}
            style={{ opacity: code.length === 6 && !loading ? 1 : 0.45 }}
            onPress={verify}
          />
        </View>
        <Muted style={{ marginTop: 16 }}>
          {secs > 0 ? `Resend code in 0:${String(secs).padStart(2, '0')}` : ''}
        </Muted>
        {secs === 0 && (
          <Text onPress={resend} style={{ color: colors.green, fontWeight: '800' }}>
            Resend code
          </Text>
        )}
        {devCode && (
          <Text
            onPress={() => setCode(devCode)}
            style={{ color: colors.blue, marginTop: 14, fontSize: 12.5, fontWeight: '700' }}
          >
            Dev OTP: {devCode} (tap to fill)
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

export function LocationPermission({ nav }: { nav: Nav }) {
  const [areas, setAreas] = useState<ApiServiceArea[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(session.preferredAreaId);
  const [manual, setManual] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    taxonomyApi
      .getServiceAreas('Ibadan')
      .then(list => {
        setAreas(list);
        if (!selectedId && list.length > 0) {
          const bodija = list.find(a => a.name.toLowerCase() === 'bodija');
          setSelectedId((bodija ?? list[0]).id);
        }
      })
      .catch(e => setError(errMsg(e)));
  }, []);

  const saveAndContinue = async (areaId?: string | null) => {
    setError(null);
    setSaving(true);
    try {
      const targetId = areaId ?? selectedId;
      if (targetId) {
        const updated = await profilesApi.updateMe({ preferredAreaId: targetId });
        syncProfile(updated);
      }
      nav.reset('customerTabs');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ ...pad, alignItems: 'center', paddingTop: 32 }}>
        <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 64 }}>📍</Text>
        </View>
        <H1 style={{ marginTop: 20, textAlign: 'center' }}>Where do you need help?</H1>
        <Muted style={{ textAlign: 'center', marginTop: 8, fontSize: 14, lineHeight: 21 }}>
          Choose your Ibadan area so we show artisans serving your neighbourhood. Your exact address is only shared with the artisan you hire.
        </Muted>
        <View style={{ alignSelf: 'stretch', marginTop: 20 }}>
          <ErrorBox message={error} />
          <Btn
            title={saving ? 'Saving location…' : 'Use Bodija (current location)'}
            onPress={() => {
              const bodija = areas.find(a => a.name.toLowerCase() === 'bodija') ?? areas[0];
              saveAndContinue(bodija?.id);
            }}
          />
          <Btn
            title={manual ? 'Hide Ibadan areas' : 'Choose neighbourhood manually'}
            kind="outline"
            style={{ marginTop: 10 }}
            onPress={() => setManual(!manual)}
          />
          {manual && (
            <View style={{ marginTop: 14 }}>
              <Muted style={{ marginBottom: 8, fontWeight: '700' }}>Select your Ibadan neighbourhood:</Muted>
              <Row style={{ flexWrap: 'wrap', marginBottom: 14 }}>
                {areas.map(a => (
                  <View key={a.id} style={{ marginBottom: 8 }}>
                    <Chip
                      label={a.name}
                      active={selectedId === a.id}
                      onPress={() => setSelectedId(a.id)}
                    />
                  </View>
                ))}
              </Row>
              <Btn
                title={saving ? 'Saving…' : 'Confirm neighbourhood'}
                onPress={() => saveAndContinue(selectedId)}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const getOnboardDraftKey = () =>
  `handygo_artisan_onboard_draft_${session.id || 'default'}`;

interface ArtisanOnboardDraft {
  step: number;
  catIds: string[];
  areaIds: string[];
  days: string[];
  hours: string;
  bio: string;
  skills: string;
  yrs: string;
  portfolioUrls: string[];
}

export function ArtisanOnboard({ nav }: { nav: Nav }) {
  const [step, setStep] = useState(0);
  const [allCats, setAllCats] = useState<ApiCategory[]>([]);
  const [allAreas, setAllAreas] = useState<ApiServiceArea[]>([]);
  const [loadingTax, setLoadingTax] = useState(true);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [rejectionBanner, setRejectionBanner] = useState<string | null>(
    session.artisanStatus === 'REJECTED' ? session.artisanRejectionReason : null,
  );
  const [catIds, setCatIds] = useState<string[]>([]);
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [days, setDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [hours, setHours] = useState('8:00 AM – 6:00 PM');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState('');
  const [yrs, setYrs] = useState('');
  const [portfolioUrls, setPortfolioUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    let alive = true;
    const draftKey = getOnboardDraftKey();

    Promise.all([
      taxonomyApi.getCategories(),
      taxonomyApi.getServiceAreas('Ibadan'),
      storage.getItem(draftKey),
      hydrateProfile(),
    ])
      .then(([cats, areas, rawDraft, profile]) => {
        if (!alive) return;
        setAllCats(cats);
        setAllAreas(areas);

        const validCatSet = new Set(cats.map(c => c.id));
        const validAreaSet = new Set(areas.map(a => a.id));

        if (profile?.artisan?.status === 'PENDING_REVIEW') {
          nav.reset('pending');
          return;
        }
        if (profile?.artisan?.status === 'REJECTED' && profile.artisan.rejectionReason) {
          setRejectionBanner(profile.artisan.rejectionReason);
        }

        let hydrated = false;
        if (rawDraft) {
          try {
            const parsed = JSON.parse(rawDraft) as Partial<ArtisanOnboardDraft>;
            if (typeof parsed.step === 'number' && parsed.step >= 0 && parsed.step <= 4) {
              setStep(parsed.step);
            }
            if (Array.isArray(parsed.catIds)) {
              const filtered = parsed.catIds.filter(id => validCatSet.has(id));
              if (filtered.length > 0) setCatIds(filtered);
            }
            if (Array.isArray(parsed.areaIds)) {
              const filtered = parsed.areaIds.filter(id => validAreaSet.has(id));
              if (filtered.length > 0) setAreaIds(filtered);
            }
            if (Array.isArray(parsed.days) && parsed.days.length > 0) setDays(parsed.days);
            if (typeof parsed.hours === 'string' && parsed.hours) setHours(parsed.hours);
            if (typeof parsed.bio === 'string') setBio(parsed.bio);
            if (typeof parsed.skills === 'string') setSkills(parsed.skills);
            if (typeof parsed.yrs === 'string') setYrs(parsed.yrs);
            if (Array.isArray(parsed.portfolioUrls)) setPortfolioUrls(parsed.portfolioUrls);
            hydrated = true;
            setDraftRestored(true);
          } catch {
            // ignore corrupted draft
          }
        }

        if (!hydrated && profile?.artisan) {
          const existing = profile.artisan;
          const existingCats = existing.categories.map(c => c.id).filter(id => validCatSet.has(id));
          const existingAreas = existing.areas.map(a => a.id).filter(id => validAreaSet.has(id));
          if (existingCats.length > 0) setCatIds(existingCats);
          if (existingAreas.length > 0) setAreaIds(existingAreas);
          if (existing.workingDays.length > 0) setDays(existing.workingDays);
          if (existing.workingHours) setHours(existing.workingHours);
          if (existing.bio) setBio(existing.bio);
          if (existing.skills.length > 0) setSkills(existing.skills.join(', '));
          if (existing.yearsExperience != null) setYrs(String(existing.yearsExperience));
          if (existing.portfolioUrls.length > 0) setPortfolioUrls(existing.portfolioUrls);
          hydrated = true;
        }

        if (!hydrated) {
          if (cats.length > 0) setCatIds([cats[0].id]);
          const bodija = areas.find(a => a.name.toLowerCase() === 'bodija') ?? areas[0];
          if (bodija) setAreaIds([bodija.id]);
        }
      })
      .catch(e => {
        if (alive) setUploadErr(errMsg(e));
      })
      .finally(() => {
        if (alive) {
          setLoadingTax(false);
          setDraftReady(true);
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  // Persist onboarding progress automatically across reloads / restarts
  useEffect(() => {
    if (!draftReady) return;
    const draft: ArtisanOnboardDraft = {
      step,
      catIds,
      areaIds,
      days,
      hours,
      bio,
      skills,
      yrs,
      portfolioUrls,
    };
    storage.setItem(getOnboardDraftKey(), JSON.stringify(draft)).catch(() => {});
  }, [draftReady, step, catIds, areaIds, days, hours, bio, skills, yrs, portfolioUrls]);

  const addPortfolioPhoto = async () => {
    setUploadErr(null);
    setUploading(true);
    try {
      const uploaded = await pickAndUploadImage('ARTISAN_PORTFOLIO');
      if (uploaded) setPortfolioUrls(prev => [...prev, uploaded.url]);
    } catch (e) {
      setUploadErr(errMsg(e));
    } finally {
      setUploading(false);
    }
  };

  const toggle = (l: string[], set: (v: string[]) => void, v: string) =>
    set(l.includes(v) ? l.filter(x => x !== v) : [...l, v]);

  const validateAndAdvance = () => {
    setUploadErr(null);
    if (step === 0 && catIds.length === 0) {
      setUploadErr('Select at least one service category to continue.');
      return;
    }
    if (step === 1 && bio.trim().length < 10) {
      setUploadErr('Please write a short service bio (at least 10 characters) before continuing.');
      return;
    }
    if (step === 3) {
      if (areaIds.length === 0) {
        setUploadErr('Select at least one Ibadan service area you cover.');
        return;
      }
      if (days.length === 0) {
        setUploadErr('Select at least one working day.');
        return;
      }
    }
    setStep(step + 1);
  };

  const submitForReview = async () => {
    if (!agree || submitting) return;
    setUploadErr(null);
    setSubmitting(true);
    try {
      const skillList = skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const parsedYears = parseInt(yrs.replace(/\D/g, ''), 10);

      const updated = await profilesApi.upsertArtisanProfile({
        displayName: session.name || 'Artisan',
        bio: bio.trim(),
        yearsExperience: Number.isNaN(parsedYears) ? undefined : parsedYears,
        skills: skillList,
        portfolioUrls,
        workingDays: days,
        workingHours: hours.trim(),
        categoryIds: catIds,
        areaIds,
        submitForReview: true,
      });
      await storage.removeItem(getOnboardDraftKey()).catch(() => {});
      syncProfile(updated);
      nav.reset('pending');
    } catch (e) {
      setUploadErr(errMsg(e));
    } finally {
      setSubmitting(false);
    }
  };

  const titles = ['Your services', 'Experience', 'Work samples', 'Coverage & hours', 'Review & submit'];
  const selectedCatNames = catIds
    .map(id => allCats.find(c => c.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const selectedAreaNames = areaIds
    .map(id => allAreas.find(a => a.id === id)?.name)
    .filter(Boolean)
    .join(', ');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`Set up profile (${step + 1}/5)`} onBack={step > 0 ? () => { setUploadErr(null); setStep(step - 1); } : undefined} />
      <Row style={{ padding: 16, paddingBottom: 0 }}>
        {titles.map((t, i) => (
          <View key={t} style={{ flex: 1, height: 4, marginRight: 4, borderRadius: 2, backgroundColor: i <= step ? colors.green : colors.border }} />
        ))}
      </Row>
      <ScrollView contentContainerStyle={pad}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <H2>{titles[step]}</H2>
          {draftRestored && (
            <Badge text="Draft restored" color={colors.blue} />
          )}
        </Row>
        {rejectionBanner && (
          <View
            style={{
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FCA5A5',
              borderRadius: radius.md,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12.5 }}>
              Changes requested by reviewer:
            </Text>
            <Text style={{ color: '#991B1B', fontSize: 12.5, marginTop: 3 }}>
              {rejectionBanner}
            </Text>
          </View>
        )}
        <ErrorBox message={uploadErr} />
        {loadingTax && <ActivityIndicator color={colors.green} style={{ marginVertical: 20 }} />}

        {!loadingTax && step === 0 && (
          <>
            <Muted style={{ marginBottom: 10 }}>Choose your primary and any secondary services.</Muted>
            <Row style={{ flexWrap: 'wrap' }}>
              {allCats.map(c => (
                <View key={c.id} style={{ marginBottom: 8 }}>
                  <Chip
                    label={`${c.icon || '🛠️'} ${c.name.split('&')[0].trim()}`}
                    active={catIds.includes(c.id)}
                    onPress={() => toggle(catIds, setCatIds, c.id)}
                  />
                </View>
              ))}
            </Row>
          </>
        )}

        {step === 1 && (
          <>
            <Input label="Years of experience" placeholder="e.g. 8" keyboardType="number-pad" value={yrs} onChangeText={setYrs} />
            <Input label="About your service (min 10 chars)" placeholder="e.g. Furniture repair, kitchen cabinets and doors across Ibadan" value={bio} onChangeText={setBio} />
            <Input label="Skills (comma-separated)" placeholder="e.g. Cabinets, Doors, Roofing" value={skills} onChangeText={setSkills} />
          </>
        )}

        {step === 2 && (
          <>
            <Muted style={{ marginBottom: 10 }}>Add photos of previous work. Customers rely on these to choose you.</Muted>
            <Row style={{ flexWrap: 'wrap' }}>
              {portfolioUrls.map((url, i) => (
                <TouchableOpacity
                  key={url + i}
                  onPress={() => setPortfolioUrls(prev => prev.filter((_, idx) => idx !== i))}
                  style={{
                    width: '30%',
                    aspectRatio: 1,
                    marginRight: '3%',
                    marginBottom: 10,
                    borderRadius: radius.md,
                    overflow: 'hidden',
                    backgroundColor: '#E0E7FF',
                  }}
                >
                  <Image source={{ uri: resolveMediaUrl(url) || url }} style={{ width: '100%', height: '100%' }} />
                  <View style={{ position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(11,26,87,0.75)', borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>✕</Text>
                  </View>
                </TouchableOpacity>
              ))}
              {portfolioUrls.length < 6 && (
                <TouchableOpacity
                  onPress={addPortfolioPhoto}
                  disabled={uploading}
                  style={{
                    width: '30%',
                    aspectRatio: 1,
                    marginRight: '3%',
                    marginBottom: 10,
                    borderRadius: radius.md,
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: colors.blue,
                    backgroundColor: '#fff',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 24, color: colors.blue }}>{uploading ? '…' : '+'}</Text>
                  <Text style={{ fontSize: 10, color: colors.blue, fontWeight: '700', marginTop: 2 }}>
                    {uploading ? 'Uploading' : 'Add photo'}
                  </Text>
                </TouchableOpacity>
              )}
            </Row>
            <Muted style={{ fontSize: 11.5, marginTop: 4 }}>
              EXIF location metadata is stripped automatically. Max 5 MB per photo.
            </Muted>
          </>
        )}

        {step === 3 && (
          <>
            <Muted style={{ marginBottom: 8 }}>Ibadan areas you serve</Muted>
            <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              {allAreas.map(a => (
                <View key={a.id} style={{ marginBottom: 8 }}>
                  <Chip label={a.name} active={areaIds.includes(a.id)} onPress={() => toggle(areaIds, setAreaIds, a.id)} />
                </View>
              ))}
            </Row>
            <Muted style={{ marginBottom: 8 }}>Working days (WAT / Africa/Lagos)</Muted>
            <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                <View key={d} style={{ marginBottom: 8 }}>
                  <Chip label={d} active={days.includes(d)} onPress={() => toggle(days, setDays, d)} />
                </View>
              ))}
            </Row>
            <Input label="Working hours" placeholder="8:00 AM – 6:00 PM" value={hours} onChangeText={setHours} />
          </>
        )}

        {step === 4 && (
          <>
            <View style={{ backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 }}>
              <Text style={{ color: colors.navy, fontWeight: '800' }}>{session.name}</Text>
              <Muted>{selectedCatNames || 'No category selected'}</Muted>
              <Muted>Serves: {selectedAreaNames || '—'}</Muted>
              <Muted>Hours: {days.join(', ')} · {hours}</Muted>
              {portfolioUrls.length > 0 && <Muted>{portfolioUrls.length} portfolio photo(s) attached</Muted>}
            </View>
            <View style={{ backgroundColor: '#F0FDF4', borderRadius: radius.md, borderWidth: 1, borderColor: colors.green, padding: 12, marginBottom: 12 }}>
              <Text style={{ color: colors.greenDark, fontWeight: '800' }}>Commission: 10%</Text>
              <Muted>Handygo keeps 10% of each completed, paid job. You'll always see this before sending a quote.</Muted>
            </View>
            <TouchableOpacity onPress={() => setAgree(!agree)} style={{ flexDirection: 'row' }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  borderWidth: 2,
                  borderColor: agree ? colors.green : colors.border,
                  backgroundColor: agree ? colors.green : '#fff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                }}
              >
                {agree && <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text>}
              </View>
              <Text style={{ flex: 1, color: colors.muted, fontSize: 13 }}>
                I accept the artisan terms, commission policy and code of conduct.
              </Text>
            </TouchableOpacity>
          </>
        )}

        <Btn
          title={step === 4 ? (submitting ? 'Submitting…' : 'Submit for review') : 'Continue'}
          style={{ marginTop: 18, opacity: step === 4 && (!agree || submitting) ? 0.45 : 1 }}
          onPress={() => {
            if (step < 4) validateAndAdvance();
            else submitForReview();
          }}
        />
        <Muted style={{ textAlign: 'center', fontSize: 11.5, marginTop: 10 }}>
          Progress is saved automatically on this device.
        </Muted>
      </ScrollView>
    </View>
  );
}

export function Pending({ nav }: { nav: Nav }) {
  const [status, setStatus] = useState(session.artisanStatus || 'PENDING_REVIEW');
  const [rejectionReason, setRejectionReason] = useState<string | null>(
    session.artisanRejectionReason,
  );
  const [checking, setChecking] = useState(false);

  const refreshStatus = async () => {
    setChecking(true);
    const prof = await hydrateProfile();
    if (prof?.artisan) {
      setStatus(prof.artisan.status);
      setRejectionReason(prof.artisan.rejectionReason ?? null);
      if (prof.artisan.status === 'ACTIVE') {
        nav.reset('artisanTabs');
      }
    }
    setChecking(false);
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  const isRejected = status === 'REJECTED';
  const isBlocked = status === 'SUSPENDED' || status === 'CLOSED';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <View
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: isRejected || isBlocked ? '#FEE2E2' : '#FEF3C7',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 56 }}>{isRejected ? '📝' : isBlocked ? '⛔' : '⏳'}</Text>
        </View>
        <H1 style={{ marginTop: 20, textAlign: 'center' }}>
          {isRejected
            ? 'Changes needed'
            : isBlocked
            ? 'Account restricted'
            : 'Profile submitted'}
        </H1>
        <Muted style={{ textAlign: 'center', marginTop: 8, fontSize: 14, lineHeight: 21 }}>
          {isRejected
            ? 'Your artisan profile submission was returned by our review team. Update the details below and resubmit.'
            : isBlocked
            ? 'Your artisan account is currently suspended or closed. Please contact Handygo support.'
            : "Our team is reviewing your profile. You'll be able to go available and receive requests once approved."}
        </Muted>
        <View style={{ marginTop: 14 }}>
          <Badge
            text={`STATUS: ${status.replace(/_/g, ' ')}`}
            color={status === 'ACTIVE' ? colors.green : isRejected || isBlocked ? colors.danger : colors.warn}
          />
        </View>
        {isRejected && rejectionReason && (
          <View
            style={{
              alignSelf: 'stretch',
              marginTop: 16,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FCA5A5',
              borderRadius: radius.md,
              padding: 14,
            }}
          >
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12.5 }}>
              Reviewer feedback:
            </Text>
            <Text style={{ color: '#991B1B', fontSize: 13, marginTop: 4 }}>
              {rejectionReason}
            </Text>
          </View>
        )}
      </View>

      {isRejected && (
        <Btn
          title="Edit & resubmit profile"
          style={{ marginTop: 22 }}
          onPress={() => nav.reset('artisanOnboard')}
        />
      )}
      <Btn
        title={checking ? 'Checking…' : 'Refresh approval status'}
        kind="outline"
        style={{ marginTop: isRejected ? 10 : 24 }}
        onPress={refreshStatus}
      />
      {!isBlocked && (
        <Btn
          title="Open my dashboard"
          kind={isRejected ? 'outline' : 'primary'}
          style={{ marginTop: 10 }}
          onPress={() => nav.reset('artisanTabs')}
        />
      )}
      <Muted style={{ textAlign: 'center', marginTop: 10 }}>
        Availability stays locked until an admin approves your profile.
      </Muted>
    </View>
  );
}
