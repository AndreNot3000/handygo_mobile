import React, { useState } from 'react';
import { View, Text, SafeAreaView, Platform, StatusBar } from 'react-native';
import { Nav } from './src/nav';
import { colors } from './src/theme';
import { Tabs } from './src/ui';
import * as C from './src/customer';
import * as A from './src/artisan';
import * as Auth from './src/auth';
import { CustomerHome } from './src/home';
import { Explore } from './src/explore';
import { ProfileScreen } from './src/profile';
import { CustomerMyJobs, ArtisanRequests, ArtisanRequestDetail, ArtisanMyJobs } from './src/jobs';

type Entry = { name: string; params?: any };

function CustomerTabs({ nav, tab, setTab }: { nav: Nav; tab: string; setTab: (k: string) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {tab === 'home' && <CustomerHome nav={nav} />}
        {tab === 'explore' && <Explore nav={nav} />}
        {tab === 'jobs' && <CustomerMyJobs nav={nav} />}
        {tab === 'messages' && <C.Messages nav={nav} />}
        {tab === 'profile' && <ProfileScreen nav={nav} role="customer" />}
      </View>
      <Tabs active={tab} onChange={setTab} items={[
        { key: 'home', label: 'Home', icon: '🏠' }, { key: 'explore', label: 'Explore', icon: '🔍' },
        { key: 'jobs', label: 'My Jobs', icon: '🧰' }, { key: 'messages', label: 'Messages', icon: '💬' }, { key: 'profile', label: 'Profile', icon: '👤' }]} />
    </View>
  );
}

function ArtisanTabs({ nav, tab, setTab }: { nav: Nav; tab: string; setTab: (k: string) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {tab === 'home' && <A.ArtisanHome nav={nav} />}
        {tab === 'requests' && <ArtisanRequests nav={nav} />}
        {tab === 'jobs' && <ArtisanMyJobs nav={nav} />}
        {tab === 'earnings' && <A.Earnings />}
        {tab === 'profile' && <ProfileScreen nav={nav} role="artisan" />}
      </View>
      <Tabs active={tab} onChange={setTab} items={[
        { key: 'home', label: 'Home', icon: '🏠' }, { key: 'requests', label: 'Requests', icon: '📥' },
        { key: 'jobs', label: 'My Jobs', icon: '🧰' }, { key: 'earnings', label: 'Earnings', icon: '💰' }, { key: 'profile', label: 'Profile', icon: '👤' }]} />
    </View>
  );
}

export default function App() {
  const [stack, setStack] = useState<Entry[]>([{ name: 'splash' }]);
  const [cTab, setCTab] = useState('home');
  const [aTab, setATab] = useState('home');
  const nav: Nav = {
    push: (name, params) => setStack(s => [...s, { name, params }]),
    pop: () => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)),
    reset: name => {
      if (name === 'customerTabs') setCTab('home');
      if (name === 'artisanTabs') setATab('home');
      setStack([{ name }]);
    },
  };
  const { name, params } = stack[stack.length - 1];
  const key = stack.length + name;
  let screen: React.ReactNode = null;
  switch (name) {
    case 'splash': screen = <Auth.Splash nav={nav} />; break;
    case 'onboarding': screen = <Auth.Onboarding nav={nav} />; break;
    case 'welcome': screen = <Auth.Welcome nav={nav} />; break;
    case 'signup': screen = <Auth.Signup nav={nav} />; break;
    case 'login': screen = <Auth.Login nav={nav} />; break;
    case 'forgot': screen = <Auth.Forgot nav={nav} />; break;
    case 'otp': screen = <Auth.Otp nav={nav} params={params} />; break;
    case 'location': screen = <Auth.LocationPermission nav={nav} />; break;
    case 'artisanOnboard': screen = <Auth.ArtisanOnboard nav={nav} />; break;
    case 'pending': screen = <Auth.Pending nav={nav} />; break;
    case 'customerTabs': screen = <CustomerTabs nav={nav} tab={cTab} setTab={setCTab} />; break;
    case 'artisanTabs': screen = <ArtisanTabs nav={nav} tab={aTab} setTab={setATab} />; break;
    case 'explore': screen = <Explore nav={nav} cat={params?.cat ?? ''} />; break;
    case 'artisanDetail': screen = <C.ArtisanDetail nav={nav} id={params.id} />; break;
    case 'postJob': screen = <C.PostJob nav={nav} />; break;
    case 'jobDetail': screen = <C.JobDetail nav={nav} />; break;
    case 'review': screen = <C.Review nav={nav} />; break;
    case 'chat': screen = <C.Chat nav={nav} who={params?.who} />; break;
    case 'requestDetail': screen = <ArtisanRequestDetail nav={nav} id={params.id} />; break;
    case 'quoteForm': screen = <A.QuoteForm nav={nav} />; break;
  }
  const inner = <SafeAreaView key={key} style={{ flex: 1, backgroundColor: colors.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }}>{screen}</SafeAreaView>;
  if (Platform.OS !== 'web') return inner;
  return (
    <View style={{ flex: 1, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 400, height: '96%' as any, maxHeight: 820, borderRadius: 36, overflow: 'hidden', borderWidth: 8, borderColor: colors.navy, backgroundColor: colors.bg }}>{inner}</View>
    </View>
  );
}




