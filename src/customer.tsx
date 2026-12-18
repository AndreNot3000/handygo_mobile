import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ApiCustomerRequest,
  ApiPublicArtisan,
  discoveryApi,
  requestsApi,
  savedArtisansStore,
} from './api/discovery';
import { disputesApi } from './api/disputes';
import { pickAndUploadImage, resolveMediaUrl } from './api/media';
import {
  ApiChatJobContext,
  ApiConversation,
  ApiMessage,
  messagesApi,
} from './api/messages';
import { ApiCategory, ApiServiceArea, taxonomyApi } from './api/profiles';
import {
  ApiJob,
  ApiQuote,
  formatKobo,
  formatSignedDeltaKobo,
  jobsApi,
  quotesApi,
} from './api/quotes';
import { ApiReview, reviewsApi } from './api/reviews';
import { storage } from './api/storage';
import { session } from './auth';
import { Nav } from './nav';
import { colors } from './theme';
import { categories, artisans, quotes, naira } from './data';
import { Avatar, Badge, Btn, Chip, Muted, Row, Stars, Timeline } from './ui';

const shadow: any = {
  shadowColor: '#0B1A57',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
  boxShadow: '0 6px 18px rgba(11,26,87,0.08)',
};

const tint: Record<string, string> = {
  carpentry: '#FEF3C7', plumbing: '#DBEAFE', electrical: '#FEF9C3', painting: '#FCE7F3',
  ac: '#CFFAFE', generator: '#FFEDD5', welding: '#FEE2E2', masonry: '#E7E5E4',
};

const CurvedHero = ({
  title,
  subtitle,
  onBack,
  right,
  bottomPad = 52,
  children,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  bottomPad?: number;
  children?: React.ReactNode;
}) => (
  <View
    style={{
      backgroundColor: colors.navy,
      paddingTop: 18,
      paddingHorizontal: 20,
      paddingBottom: bottomPad,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      overflow: 'hidden',
    }}
  >
    <View style={{ position: 'absolute', right: -45, top: -45, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.blue, opacity: 0.32 }} />
    <View style={{ position: 'absolute', left: -55, bottom: -65, width: 160, height: 160, borderRadius: 80, backgroundColor: colors.green, opacity: 0.22 }} />
    <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
      <Row style={{ flex: 1 }}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: 'rgba(255,255,255,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>←</Text>
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800' }} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={{ color: '#CBD5E1', fontSize: 12.5, marginTop: 2 }}>{subtitle}</Text>}
        </View>
      </Row>
      {right}
    </Row>
    {children}
  </View>
);

/* ============================================================
   1. ARTISAN DETAIL (PUBLIC PROFILE)
   ============================================================ */

export function ArtisanDetail({ nav, id }: { nav: Nav; id: string }) {
  const [artisan, setArtisan] = useState<ApiPublicArtisan | null>(null);
  const [liveReviews, setLiveReviews] = useState<ApiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.all([
      discoveryApi.getPublicArtisan(id),
      savedArtisansStore.getIds(session.id),
      reviewsApi.listForArtisan(id, { limit: 20 }).catch(() => null),
    ])
      .then(([prof, savedIds, revRes]) => {
        if (!alive) return;
        setArtisan(prof);
        setSaved(savedIds.includes(prof.id));
        if (revRes) {
          setLiveReviews(revRes.reviews);
        }
      })
      .catch((e: any) => {
        if (alive) setError(e?.message || 'Artisan profile could not be loaded.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [id]);

  const toggleSave = async () => {
    if (!artisan) return;
    const next = await savedArtisansStore.toggle(session.id, artisan.id);
    setSaved(next);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <CurvedHero title="Artisan Profile" onBack={nav.pop} bottomPad={16} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.green} size="large" />
          <Muted style={{ marginTop: 10 }}>Loading approved profile…</Muted>
        </View>
      </View>
    );
  }

  if (error || !artisan) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <CurvedHero title="Artisan Profile" onBack={nav.pop} bottomPad={16} />
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 42 }}>🔍</Text>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17, marginTop: 10 }}>
            Profile unavailable
          </Text>
          <Muted style={{ textAlign: 'center', marginTop: 6 }}>
            {error || 'This artisan profile is no longer available.'}
          </Muted>
          <Btn title="Go back" kind="outline" style={{ marginTop: 18, minWidth: 160 }} onPress={nav.pop} />
        </View>
      </View>
    );
  }

  const initials =
    artisan.displayName
      .split(' ')
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'HG';
  const primaryCat = artisan.categories[0]?.name || 'Service Specialist';
  const primaryArea = artisan.areas[0]?.name || 'Ibadan';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <CurvedHero
        title="Artisan Profile"
        subtitle={`${primaryCat.split('&')[0].trim()} · ${primaryArea}`}
        onBack={nav.pop}
        bottomPad={16}
        right={
          <TouchableOpacity
            onPress={toggleSave}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: 'rgba(255,255,255,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 18 }}>{saved ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        {/* Identity banner card */}
        <View style={{ marginHorizontal: 20, backgroundColor: colors.navy, borderRadius: 24, padding: 20, alignItems: 'center', overflow: 'hidden', ...shadow }}>
          <View style={{ position: 'absolute', right: -45, top: -45, width: 150, height: 150, borderRadius: 75, backgroundColor: colors.blue, opacity: 0.3 }} />
          <View style={{ position: 'absolute', left: -50, bottom: -55, width: 140, height: 140, borderRadius: 70, backgroundColor: colors.green, opacity: 0.22 }} />
          <View style={{ padding: 4, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.22)' }}>
            <View style={{ padding: 3, borderRadius: 48, backgroundColor: '#fff' }}>
              <Avatar initials={initials} photoUrl={artisan.photoUrl} size={78} />
            </View>
            <View
              style={{
                position: 'absolute',
                right: 5,
                bottom: 5,
                width: 18,
                height: 18,
                borderRadius: 9,
                backgroundColor: artisan.available ? colors.green : colors.warn,
                borderWidth: 3,
                borderColor: colors.navy,
              }}
            />
          </View>
          <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 10 }}>{artisan.displayName}</Text>
          <Text style={{ color: '#CBD5E1', fontSize: 13, marginTop: 2, textAlign: 'center' }}>
            {primaryCat}
            {artisan.yearsExperience != null ? ` · ${artisan.yearsExperience} yrs experience` : ''} · {primaryArea}
          </Text>
          <Row style={{ marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {artisan.approved && (
              <View style={{ backgroundColor: 'rgba(29,185,84,0.24)', borderWidth: 1, borderColor: 'rgba(29,185,84,0.6)', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
                <Text style={{ color: '#86EFAC', fontSize: 11.5, fontWeight: '800' }}>✓ Approved artisan</Text>
              </View>
            )}
            <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5, marginBottom: 4 }}>
              <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>
                {artisan.available ? '● Available now' : '● Currently busy'}
              </Text>
            </View>
          </Row>
        </View>

        {/* 3-stat card */}
        <Row style={{ marginTop: 14, marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 15, ...shadow }}>
          {[
            [artisan.ratingCount > 0 ? `${artisan.ratingAvg.toFixed(1)} ★` : 'New', `${artisan.ratingCount} reviews`, colors.warn],
            [String(artisan.completedJobs), 'Jobs done', colors.navy],
            [artisan.yearsExperience != null ? `${artisan.yearsExperience} yrs` : '—', 'Experience', colors.green],
          ].map(([v, l, c], i) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: '#EEF2F7' }}>
              <Text style={{ color: c, fontSize: 18, fontWeight: '800' }}>{v}</Text>
              <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </Row>

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          {/* About, Skills, Working Hours & Service Areas */}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, ...shadow }}>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5 }}>About</Text>
            <Muted style={{ marginTop: 6 }}>
              {artisan.bio || 'Approved Handygo specialist serving Ibadan with transparent written quotes.'}
            </Muted>

            {artisan.skills.length > 0 && (
              <>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginTop: 14, marginBottom: 8 }}>Skills</Text>
                <Row style={{ flexWrap: 'wrap' }}>
                  {artisan.skills.map(skill => (
                    <View key={skill} style={{ backgroundColor: '#F0FDF4', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, marginRight: 6, marginBottom: 6 }}>
                      <Text style={{ color: colors.greenDark, fontSize: 12, fontWeight: '700' }}>• {skill}</Text>
                    </View>
                  ))}
                </Row>
              </>
            )}

            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginTop: 12, marginBottom: 8 }}>Service areas in Ibadan</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              {artisan.areas.map(area => (
                <View key={area.id} style={{ backgroundColor: '#EEF2FF', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6, marginRight: 6, marginBottom: 6 }}>
                  <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '700' }}>📍 {area.name}</Text>
                </View>
              ))}
            </Row>

            {(artisan.workingDays.length > 0 || artisan.workingHours) && (
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>
                🕒 {artisan.workingDays.join(', ')} {artisan.workingHours ? `· ${artisan.workingHours}` : ''} ({artisan.timezone || 'Africa/Lagos'})
              </Text>
            )}
          </View>

          {/* Portfolio work samples */}
          {artisan.portfolioUrls.length > 0 && (
            <>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginBottom: 10 }}>Work samples</Text>
              <Row style={{ flexWrap: 'wrap', marginBottom: 14 }}>
                {artisan.portfolioUrls.map((url, i) => (
                  <View
                    key={url + i}
                    style={{
                      width: '31%',
                      aspectRatio: 1,
                      marginRight: i % 3 === 2 ? 0 : '3.5%',
                      marginBottom: 10,
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: '#E0E7FF',
                      ...shadow,
                    }}
                  >
                    <Image
                      source={{ uri: resolveMediaUrl(url) || url }}
                      style={{ width: '100%', height: '100%' }}
                    />
                  </View>
                ))}
              </Row>
            </>
          )}

          {/* Reviews (live from GET /api/v1/artisans/:id/reviews) */}
          <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16 }}>Customer reviews</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{artisan.ratingCount} total</Text>
          </Row>
          {liveReviews.length === 0 && artisan.recentReviews.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 14, ...shadow }}>
              <Muted>No completed-job reviews yet. Verified reviews appear here once jobs are completed.</Muted>
            </View>
          ) : (
            (liveReviews.length > 0
              ? liveReviews
              : artisan.recentReviews.map(r => ({
                  id: r.id,
                  jobId: '',
                  rating: r.rating,
                  tags: [] as string[],
                  comment: r.comment,
                  authorName: r.authorName,
                  authorPhotoUrl: null,
                  jobTitle: '',
                  categoryName: '',
                  areaName: '',
                  verifiedJob: true,
                  createdAt: r.createdAt,
                }))
            ).map(rev => (
              <View key={rev.id} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 12, ...shadow }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Row style={{ flex: 1, marginRight: 8 }}>
                    <Avatar
                      initials={initialsFrom(rev.authorName)}
                      photoUrl={rev.authorPhotoUrl}
                      size={34}
                    />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Row style={{ alignItems: 'center' }}>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5 }}>
                          {rev.authorName}
                        </Text>
                        {rev.verifiedJob && (
                          <Text style={{ color: colors.greenDark, fontSize: 10.5, fontWeight: '800', marginLeft: 6 }}>
                            ✓ Verified job
                          </Text>
                        )}
                      </Row>
                      <Text style={{ color: colors.muted, fontSize: 11 }}>
                        {rev.jobTitle ? `${rev.jobTitle} · ` : ''}
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </Row>
                  <Stars rating={rev.rating} />
                </Row>
                {rev.tags.length > 0 && (
                  <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
                    {rev.tags.map(t => (
                      <View
                        key={t}
                        style={{
                          backgroundColor: '#EEF2FF',
                          borderRadius: 10,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          marginRight: 6,
                          marginBottom: 4,
                        }}
                      >
                        <Text style={{ color: colors.blue, fontSize: 10.5, fontWeight: '700' }}>
                          {t}
                        </Text>
                      </View>
                    ))}
                  </Row>
                )}
                {rev.comment && (
                  <Text style={{ color: colors.navy, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
                    {rev.comment}
                  </Text>
                )}
              </View>
            ))
          )}

          {/* Privacy & approval disclosure */}
          <View style={{ backgroundColor: '#EEF2FF', borderRadius: 14, padding: 12, marginBottom: 16 }}>
            <Text style={{ color: colors.navy, fontSize: 12, lineHeight: 18 }}>
              🛡️ Approved profiles have been reviewed by Handygo operations. Exact personal phone and address details are never exposed publicly.
            </Text>
          </View>

          {/* Action bar */}
          <Row>
            <Btn title="💬 Message" kind="outline" style={{ flex: 1, marginRight: 10 }} onPress={() => nav.push('chat', { who: artisan.displayName })} />
            <Btn
              title="Request quote"
              style={{ flex: 1.4 }}
              onPress={() =>
                nav.push('postJob', {
                  targetArtisanId: artisan.id,
                  targetArtisanName: artisan.displayName,
                  categoryId: artisan.categories[0]?.id,
                })
              }
            />
          </Row>
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   2. POST A JOB (4-STEP WIZARD)
   ============================================================ */

const getPostJobDraftKey = () =>
  `handygo_postjob_draft_${session.id || 'default'}`;

const makeIdempotencyKey = () =>
  `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;

export function PostJob({
  nav,
  params,
}: {
  nav: Nav;
  params?: { targetArtisanId?: string; targetArtisanName?: string; categoryId?: string };
}) {
  const [step, setStep] = useState(0);
  const [allCats, setAllCats] = useState<ApiCategory[]>([]);
  const [allAreas, setAllAreas] = useState<ApiServiceArea[]>([]);
  const [loadingTax, setLoadingTax] = useState(true);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => makeIdempotencyKey());
  const [catId, setCatId] = useState<string>(params?.categoryId || '');
  const [areaId, setAreaId] = useState<string>(session.preferredAreaId || '');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [address, setAddress] = useState('');
  const [urgency, setUrgency] = useState<'URGENT' | 'SOON' | 'FLEXIBLE'>('URGENT');
  const [dispatch, setDispatch] = useState<'match' | 'direct'>(
    params?.targetArtisanId ? 'direct' : 'match',
  );
  const [photos, setPhotos] = useState<Array<{ id: string; previewUrl: string }>>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const draftKey = getPostJobDraftKey();
    Promise.all([
      taxonomyApi.getCategories(),
      taxonomyApi.getServiceAreas('Ibadan'),
      params?.targetArtisanId ? Promise.resolve(null) : storage.getItem(draftKey),
    ])
      .then(([cats, areas, rawDraft]) => {
        if (!alive) return;
        setAllCats(cats);
        setAllAreas(areas);
        const validCatSet = new Set(cats.map(c => c.id));
        const validAreaSet = new Set(areas.map(a => a.id));

        let restored = false;
        if (rawDraft) {
          try {
            const parsed = JSON.parse(rawDraft);
            if (typeof parsed.step === 'number' && parsed.step >= 0 && parsed.step <= 3) {
              setStep(parsed.step);
            }
            if (parsed.catId && validCatSet.has(parsed.catId)) setCatId(parsed.catId);
            if (parsed.areaId && validAreaSet.has(parsed.areaId)) setAreaId(parsed.areaId);
            if (typeof parsed.title === 'string') setTitle(parsed.title);
            if (typeof parsed.desc === 'string') setDesc(parsed.desc);
            if (parsed.answers && typeof parsed.answers === 'object') setAnswers(parsed.answers);
            if (typeof parsed.address === 'string') setAddress(parsed.address);
            if (['URGENT', 'SOON', 'FLEXIBLE'].includes(parsed.urgency)) setUrgency(parsed.urgency);
            if (Array.isArray(parsed.photos)) setPhotos(parsed.photos);
            if (typeof parsed.idempotencyKey === 'string' && parsed.idempotencyKey.length >= 8) {
              setIdempotencyKey(parsed.idempotencyKey);
            }
            restored = true;
            setDraftRestored(true);
          } catch {
            // ignore corrupt draft
          }
        }

        if (!restored) {
          if (!params?.categoryId && cats.length > 0) {
            setCatId(cats[0].id);
          }
          if (!session.preferredAreaId && areas.length > 0) {
            const bodija = areas.find(a => a.slug === 'bodija') ?? areas[0];
            setAreaId(bodija.id);
          }
        }
      })
      .catch((e: any) => {
        if (alive) setErrorMsg(e?.message || 'Could not load categories and Ibadan areas.');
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

  // Auto-save PostJob draft & stable idempotencyKey across reloads/restarts
  useEffect(() => {
    if (!draftReady || params?.targetArtisanId) return;
    storage
      .setItem(
        getPostJobDraftKey(),
        JSON.stringify({
          step,
          catId,
          areaId,
          title,
          desc,
          answers,
          address,
          urgency,
          photos,
          idempotencyKey,
        }),
      )
      .catch(() => {});
  }, [draftReady, step, catId, areaId, title, desc, answers, address, urgency, photos, idempotencyKey]);

  const handleAddJobPhoto = async () => {
    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await pickAndUploadImage('JOB_REQUEST');
      if (uploaded) {
        setPhotos(prev => [
          ...prev,
          { id: uploaded.id, previewUrl: uploaded.signedUrl || uploaded.url },
        ]);
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const steps = ['Service', 'Details', 'Location', 'Review'];
  const catObj = allCats.find(c => c.id === catId) || allCats[0];
  const areaObj = allAreas.find(a => a.id === areaId) || allAreas[0];

  const validateAndAdvance = () => {
    setErrorMsg(null);
    if (step === 0 && !catId) {
      setErrorMsg('Please choose a service category.');
      return;
    }
    if (step === 1) {
      if (title.trim().length < 5) {
        setErrorMsg('Job title must be at least 5 characters.');
        return;
      }
      if (desc.trim().length < 10) {
        setErrorMsg('Please describe the work in at least 10 characters.');
        return;
      }
    }
    if (step === 2) {
      if (!areaId) {
        setErrorMsg('Please choose your Ibadan neighbourhood.');
        return;
      }
      if (address.trim().length < 5) {
        setErrorMsg('Please enter your street address (kept private until you select an artisan).');
        return;
      }
    }
    setStep(step + 1);
  };

  const publishRequest = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const cleanAnswers = Object.fromEntries(
        Object.entries(answers).filter(([, v]) => v !== '' && v !== undefined && v !== null),
      );
      const isDirect = dispatch === 'direct' && Boolean(params?.targetArtisanId);
      await requestsApi.create({
        categoryId: catId,
        areaId,
        title: title.trim(),
        description: desc.trim(),
        urgency,
        addressLine: address.trim(),
        dispatchMode: isDirect ? 'DIRECT' : 'MARKETPLACE',
        idempotencyKey,
        ...(isDirect && params?.targetArtisanId
          ? { targetArtisanId: params.targetArtisanId }
          : {}),
        ...(Object.keys(cleanAnswers).length > 0 ? { categoryAnswers: cleanAnswers } : {}),
        ...(photos.length > 0 ? { mediaAssetIds: photos.map(p => p.id) } : {}),
      });
      await storage.removeItem(getPostJobDraftKey()).catch(() => {});
      nav.reset('customerTabs');
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not publish job request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <CurvedHero
        title="Post a Job"
        subtitle={`Step ${step + 1} of 4 · ${steps[step]}`}
        onBack={() => {
          setErrorMsg(null);
          if (step > 0) setStep(step - 1);
          else nav.pop();
        }}
        bottomPad={18}
      >
        <Row style={{ marginTop: 14 }}>
          {steps.map((st, i) => (
            <View key={st} style={{ flex: 1, marginRight: i < 3 ? 6 : 0 }}>
              <View style={{ height: 5, borderRadius: 3, backgroundColor: i <= step ? colors.green : 'rgba(255,255,255,0.2)' }} />
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: i <= step ? '#fff' : '#94A3B8', marginTop: 5 }}>{st}</Text>
            </View>
          ))}
        </Row>
      </CurvedHero>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        <View style={{ paddingHorizontal: 20 }}>
          {draftRestored && (
            <View style={{ alignSelf: 'flex-start', marginBottom: 10 }}>
              <Badge text="✓ Draft restored" color={colors.blue} />
            </View>
          )}
          {errorMsg && (
            <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 14, padding: 12, marginBottom: 12 }}>
              <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '700' }}>⚠ {errorMsg}</Text>
            </View>
          )}

          {loadingTax && <ActivityIndicator color={colors.green} style={{ marginVertical: 20 }} />}

          {!loadingTax && step === 0 && (
            <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, ...shadow }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginBottom: 4 }}>What service do you need?</Text>
              <Muted style={{ marginBottom: 14 }}>Pick the closest category so we match approved artisans.</Muted>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
                {allCats.map(c => {
                  const sel = c.id === catId;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      activeOpacity={0.85}
                      onPress={() => {
                        setCatId(c.id);
                        setAnswers({});
                      }}
                      style={{
                        width: '25%',
                        alignItems: 'center',
                        paddingVertical: 8,
                      }}
                    >
                      <View
                        style={{
                          width: 60,
                          height: 60,
                          borderRadius: 18,
                          backgroundColor: sel ? colors.navy : tint[c.slug] || '#EEF2FF',
                          borderWidth: sel ? 2.5 : 0,
                          borderColor: colors.green,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 26 }}>{c.icon || '🛠️'}</Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: sel ? '800' : '600',
                          color: sel ? colors.greenDark : colors.navy,
                          marginTop: 5,
                          textAlign: 'center',
                        }}
                        numberOfLines={1}
                      >
                        {c.name.split('&')[0].trim()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, ...shadow }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginBottom: 12 }}>Describe the work</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Job title</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Fix damaged kitchen cabinet doors"
                placeholderTextColor="#9CA3AF"
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 12, color: colors.navy, fontWeight: '600', marginBottom: 12 }}
              />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Details & symptoms</Text>
              <TextInput
                value={desc}
                onChangeText={setDesc}
                placeholder="Explain what needs fixing, approximate size, or materials needed…"
                placeholderTextColor="#9CA3AF"
                multiline
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 12, minHeight: 84, color: colors.navy, marginBottom: 14 }}
              />

              {/* Dynamic structured CategoryQuestion inputs from PostgreSQL */}
              {(catObj?.questions ?? []).length > 0 && (
                <View style={{ marginBottom: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.navy, marginBottom: 8 }}>
                    {catObj?.name.split('&')[0].trim()} details (optional)
                  </Text>
                  {(catObj?.questions ?? []).map(q => (
                    <View key={q.id} style={{ marginBottom: 10 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>
                        {q.label}
                      </Text>
                      {q.inputType === 'SELECT' && Array.isArray(q.options) ? (
                        <Row style={{ flexWrap: 'wrap' }}>
                          {q.options.map(opt => (
                            <View key={opt} style={{ marginBottom: 6 }}>
                              <Chip
                                label={opt}
                                active={answers[q.fieldKey] === opt}
                                onPress={() => setAnswers(prev => ({ ...prev, [q.fieldKey]: opt }))}
                              />
                            </View>
                          ))}
                        </Row>
                      ) : q.inputType === 'BOOLEAN' ? (
                        <Row>
                          {(['Yes', 'No'] as const).map(opt => (
                            <Chip
                              key={opt}
                              label={opt}
                              active={answers[q.fieldKey] === (opt === 'Yes')}
                              onPress={() => setAnswers(prev => ({ ...prev, [q.fieldKey]: opt === 'Yes' }))}
                            />
                          ))}
                        </Row>
                      ) : (
                        <TextInput
                          value={String(answers[q.fieldKey] ?? '')}
                          onChangeText={v => setAnswers(prev => ({ ...prev, [q.fieldKey]: v }))}
                          placeholder={q.description || 'Enter details'}
                          placeholderTextColor="#9CA3AF"
                          style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 10, color: colors.navy }}
                        />
                      )}
                    </View>
                  ))}
                </View>
              )}

              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 4 }}>Private job photos (optional)</Text>
              <Muted style={{ fontSize: 11.5, marginBottom: 10 }}>Only matched approved artisans can view these photos. EXIF GPS is stripped automatically.</Muted>
              <Row style={{ flexWrap: 'wrap' }}>
                {photos.map((p, i) => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setPhotos(prev => prev.filter((_, idx) => idx !== i))}
                    style={{ width: 82, height: 82, marginRight: 10, marginBottom: 8, borderRadius: 16, overflow: 'hidden', backgroundColor: '#EEF2FF' }}
                  >
                    <Image source={{ uri: resolveMediaUrl(p.previewUrl) || p.previewUrl }} style={{ width: '100%', height: '100%' }} />
                    <View style={{ position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(11,26,87,0.75)', borderRadius: 9, width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>✕</Text>
                    </View>
                  </TouchableOpacity>
                ))}
                {photos.length < 5 && (
                  <TouchableOpacity
                    onPress={handleAddJobPhoto}
                    disabled={uploadingPhoto}
                    style={{ width: 82, height: 82, marginBottom: 8, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ fontSize: 22, color: colors.blue }}>{uploadingPhoto ? '…' : '＋'}</Text>
                    <Text style={{ fontSize: 10.5, color: colors.blue, fontWeight: '700' }}>
                      {uploadingPhoto ? 'Uploading' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                )}
              </Row>
            </View>
          )}

          {step === 2 && (
            <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, ...shadow }}>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginBottom: 12 }}>Location & timing</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 8 }}>Ibadan neighbourhood</Text>
              <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
                {allAreas.map(a => (
                  <View key={a.id} style={{ marginBottom: 6 }}>
                    <Chip label={a.name} active={areaId === a.id} onPress={() => setAreaId(a.id)} />
                  </View>
                ))}
              </Row>

              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 5 }}>Exact service address</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="e.g. 12 Old Bodija Estate Road, Ibadan"
                placeholderTextColor="#9CA3AF"
                style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, padding: 11, color: colors.navy, marginBottom: 10 }}
              />
              <View style={{ backgroundColor: '#F0FDF4', borderRadius: 12, padding: 10, marginBottom: 14 }}>
                <Text style={{ color: colors.greenDark, fontSize: 11.5, fontWeight: '700' }}>
                  🔒 Privacy: Artisans only see "{areaObj?.name || 'your neighbourhood'}" until you accept a quote.
                </Text>
              </View>

              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.navy, marginBottom: 6 }}>Urgency</Text>
              <Row style={{ marginBottom: 4 }}>
                {(
                  [
                    ['URGENT', 'Urgent'],
                    ['SOON', 'This week'],
                    ['FLEXIBLE', 'Flexible'],
                  ] as const
                ).map(([val, label]) => (
                  <Chip key={val} label={label} active={urgency === val} onPress={() => setUrgency(val)} />
                ))}
              </Row>
            </View>
          )}

          {step === 3 && (
            <>
              <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 14, ...shadow }}>
                <Row>
                  <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: tint[catObj?.slug || ''] || '#FEF3C7', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Text style={{ fontSize: 24 }}>{catObj?.icon || '🛠️'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Badge text={urgency} color={urgency === 'URGENT' ? colors.danger : colors.green} />
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 4 }}>{title}</Text>
                    <Muted>{catObj?.name} · {areaObj?.name}, Ibadan</Muted>
                  </View>
                </Row>
                <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 10 }}>{desc}</Text>
                <Row style={{ marginTop: 10, flexWrap: 'wrap' }}>
                  <Badge text={`📷 ${photos.length} photo${photos.length === 1 ? '' : 's'}`} color={colors.blue} />
                  <View style={{ width: 8 }} />
                  <Badge text="🔒 Address hidden until hired" color={colors.purple} />
                </Row>
              </View>

              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, marginBottom: 8 }}>Who should receive this request?</Text>
              {[
                {
                  key: 'match',
                  title: 'Matching artisans nearby (up to 5 quotes)',
                  sub: `Approved ${catObj?.name.split('&')[0].trim().toLowerCase() || 'service'} specialists serving ${areaObj?.name || 'your area'}.`,
                },
                ...(params?.targetArtisanId
                  ? [
                      {
                        key: 'direct',
                        title: `Direct to ${params.targetArtisanName || 'selected artisan'}`,
                        sub: 'Only this artisan will receive and quote your request.',
                      },
                    ]
                  : []),
              ].map(opt => {
                const act = dispatch === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setDispatch(opt.key as any)}
                    style={{
                      backgroundColor: '#fff',
                      borderRadius: 18,
                      padding: 14,
                      marginBottom: 10,
                      borderWidth: 2,
                      borderColor: act ? colors.green : colors.border,
                      ...shadow,
                    }}
                  >
                    <Row>
                      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: act ? colors.green : colors.muted, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                        {act && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green }} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>{opt.title}</Text>
                        <Muted style={{ fontSize: 12 }}>{opt.sub}</Muted>
                      </View>
                    </Row>
                  </TouchableOpacity>
                );
              })}
            </>
          )}

          <Row style={{ marginTop: 16 }}>
            {step > 0 && (
              <Btn
                title="Back"
                kind="outline"
                style={{ flex: 1, marginRight: 10 }}
                onPress={() => {
                  setErrorMsg(null);
                  setStep(step - 1);
                }}
              />
            )}
            <Btn
              title={
                step === 3
                  ? submitting
                    ? 'Publishing…'
                    : 'Publish job request'
                  : 'Continue →'
              }
              style={{ flex: 2, opacity: submitting ? 0.6 : 1 }}
              onPress={() => (step === 3 ? publishRequest() : validateAndAdvance())}
            />
          </Row>
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   3. JOB DETAILS (QUOTE COMPARISON + SELECTED TRACKING)
   ============================================================ */

function jobTimelineStep(status: string): number {
  switch (status) {
    case 'DRAFT':
    case 'OPEN_FOR_QUOTES':
    case 'QUOTES_RECEIVED':
      return 0;
    case 'QUOTE_SELECTED':
    case 'AWAITING_ARTISAN_CONFIRMATION':
      return 2;
    case 'CONFIRMED':
    case 'SCHEDULED':
      return 3;
    case 'IN_PROGRESS':
      return 4;
    case 'COMPLETION_SUBMITTED':
      return 5;
    case 'COMPLETED':
    case 'CLOSED':
    case 'CONFIRMED_COMPLETE':
      return 7;
    default:
      return 1;
  }
}

function compactJobBadge(status: string): string {
  switch (status) {
    case 'AWAITING_ARTISAN_CONFIRMATION':
      return 'AWAITING CONFIRM';
    case 'COMPLETION_SUBMITTED':
      return 'REVIEW WORK';
    case 'COMPLETED':
    case 'CLOSED':
    case 'CONFIRMED_COMPLETE':
      return 'COMPLETED';
    default:
      return status.replace(/_/g, ' ');
  }
}

function prettyJobStatus(status: string): string {
  return status.replace(/_/g, ' ');
}

function initialsFrom(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'HG'
  );
}

export function JobDetail({
  nav,
  params,
}: {
  nav: Nav;
  params?: { requestId?: string; jobId?: string };
}) {
  const [request, setRequest] = useState<ApiCustomerRequest | null>(null);
  const [liveQuotes, setLiveQuotes] = useState<ApiQuote[]>([]);
  const [activeJob, setActiveJob] = useState<ApiJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<string | null>(null);
  const [confirmingQuoteId, setConfirmingQuoteId] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [jobActionBusy, setJobActionBusy] = useState<string | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('Work differs from scope');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState<
    Array<{ id: string; previewUrl: string }>
  >([]);
  const [disputeUploading, setDisputeUploading] = useState(false);
  const [disputeReplyText, setDisputeReplyText] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let resolvedReqId = params?.requestId || '';
      let loadedJob: ApiJob | null = null;

      if (params?.jobId) {
        loadedJob = await jobsApi.getById(params.jobId);
        resolvedReqId = loadedJob.requestId;
      }

      if (!resolvedReqId) {
        const mine = await requestsApi.listMine({ limit: 1 });
        if (mine.requests.length > 0) {
          resolvedReqId = mine.requests[0].id;
        }
      }

      if (!resolvedReqId) {
        setRequest(null);
        setLiveQuotes([]);
        setActiveJob(null);
        return;
      }

      const [reqData, quotesRes] = await Promise.all([
        requestsApi.getById(resolvedReqId) as Promise<ApiCustomerRequest>,
        quotesApi
          .listForRequest(resolvedReqId)
          .catch(() => ({ quotes: [] as ApiQuote[], meta: { requestId: resolvedReqId, requestStatus: '', total: 0, commissionBps: 1000 } })),
      ]);

      setRequest(reqData);
      setLiveQuotes(quotesRes.quotes);

      if (!loadedJob && reqData.jobId) {
        loadedJob = await jobsApi.getById(reqData.jobId).catch(() => null);
      }
      setActiveJob(loadedJob);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load job details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [params?.requestId, params?.jobId]);

  const handleSelectQuote = async (q: ApiQuote) => {
    if (selectingId) return;
    setSelectingId(q.id);
    setErrorMsg(null);
    setInfoBanner(null);
    try {
      const job = await jobsApi.acceptQuote(q.id, q.currentVersion);
      setActiveJob(job);
      setConfirmingQuoteId(null);
      // Reload request & quotes so competing quotes reflect DECLINED in PostgreSQL
      if (request) {
        const [reqData, quotesRes] = await Promise.all([
          requestsApi.getById(request.id) as Promise<ApiCustomerRequest>,
          quotesApi.listForRequest(request.id),
        ]);
        setRequest(reqData);
        setLiveQuotes(quotesRes.quotes);
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not accept quotation. Refreshing latest quotes…');
      setConfirmingQuoteId(null);
      // Re-fetch authoritative state on 409 conflicts (revised/expired/already accepted)
      await loadData();
    } finally {
      setSelectingId(null);
    }
  };

  const handleCancelRequest = async () => {
    if (!request || cancelling) return;
    setCancelling(true);
    setErrorMsg(null);
    try {
      const updated = await requestsApi.cancel(request.id, 'Cancelled by customer');
      setRequest(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not cancel request.');
    } finally {
      setCancelling(false);
    }
  };

  const handleRespondChangeOrder = async (
    changeOrderId: string,
    decision: 'APPROVE' | 'REJECT',
  ) => {
    if (jobActionBusy) return;
    setJobActionBusy(changeOrderId);
    setErrorMsg(null);
    setInfoBanner(null);
    try {
      const res = await jobsApi.respondChangeOrder(changeOrderId, decision);
      setActiveJob(res.job);
      if (res.returnedToInProgress) {
        setInfoBanner(
          '✓ Change order approved and agreed price updated. Because the scope changed after completion was submitted, the job has returned to In Progress so the artisan can submit fresh completion evidence.',
        );
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not respond to change order.');
      await loadData();
    } finally {
      setJobActionBusy(null);
    }
  };

  const handleConfirmCompletion = async () => {
    if (!activeJob || jobActionBusy) return;
    setJobActionBusy('confirm_complete');
    setErrorMsg(null);
    try {
      const updated = await jobsApi.confirmCompletion(
        activeJob.id,
        'Customer confirmed job completed satisfactorily',
      );
      setActiveJob(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not confirm completion.');
    } finally {
      setJobActionBusy(null);
    }
  };

  const handleCancelJob = async () => {
    if (!activeJob || jobActionBusy) return;
    setJobActionBusy('cancel_job');
    setErrorMsg(null);
    try {
      const updated = await jobsApi.cancel(activeJob.id, 'Cancelled by customer');
      setActiveJob(updated);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not cancel job.');
    } finally {
      setJobActionBusy(null);
    }
  };

  const handleAddDisputePhoto = async () => {
    if (disputeUploading || disputeEvidence.length >= 6) return;
    setDisputeUploading(true);
    setErrorMsg(null);
    try {
      const uploaded = await pickAndUploadImage('JOB_REQUEST');
      if (uploaded) {
        setDisputeEvidence(prev => [
          ...prev,
          { id: uploaded.id, previewUrl: uploaded.signedUrl || uploaded.url },
        ]);
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not upload evidence photo.');
    } finally {
      setDisputeUploading(false);
    }
  };

  const handleOpenDispute = async () => {
    if (!activeJob || jobActionBusy) return;
    if (disputeDesc.trim().length < 10) {
      setErrorMsg('Please describe the issue in at least 10 characters.');
      return;
    }
    setJobActionBusy('open_dispute');
    setErrorMsg(null);
    setInfoBanner(null);
    try {
      await disputesApi.open(activeJob.id, {
        reason: disputeReason,
        description: disputeDesc.trim(),
        evidenceMediaIds:
          disputeEvidence.length > 0 ? disputeEvidence.map(e => e.id) : undefined,
      });
      setDisputeOpen(false);
      setDisputeDesc('');
      setDisputeEvidence([]);
      setInfoBanner(
        '⚖️ Dispute logged for Handygo operations review. The other party can now submit a response.',
      );
      await loadData();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not open dispute.');
      if (e?.status === 409) await loadData();
    } finally {
      setJobActionBusy(null);
    }
  };

  const handleRespondDispute = async (disputeId: string) => {
    if (!activeJob || jobActionBusy) return;
    if (disputeReplyText.trim().length < 5) {
      setErrorMsg('Please enter at least 5 characters for your response.');
      return;
    }
    setJobActionBusy(`respond_${disputeId}`);
    setErrorMsg(null);
    setInfoBanner(null);
    try {
      await disputesApi.respond(disputeId, {
        responseText: disputeReplyText.trim(),
      });
      setDisputeReplyText('');
      setInfoBanner('✓ Your dispute response has been submitted for admin review.');
      await loadData();
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not submit dispute response.');
      if (e?.status === 409) await loadData();
    } finally {
      setJobActionBusy(null);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <CurvedHero title="Job Details" onBack={nav.pop} bottomPad={16} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.green} size="large" />
          <Muted style={{ marginTop: 10 }}>Loading quotes & job status…</Muted>
        </View>
      </View>
    );
  }

  if (!request && !activeJob) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <CurvedHero title="Job Details" onBack={nav.pop} bottomPad={16} />
        <View style={{ padding: 24, alignItems: 'center' }}>
          {errorMsg ? (
            <Text style={{ color: colors.danger, fontWeight: '800', textAlign: 'center', marginBottom: 12 }}>
              ⚠ {errorMsg}
            </Text>
          ) : (
            <>
              <Text style={{ fontSize: 38 }}>📋</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17, marginTop: 8 }}>
                No job request selected
              </Text>
              <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                Post a job request to start receiving comparable quotes from verified Ibadan artisans.
              </Muted>
            </>
          )}
          <Btn title="Post a job" style={{ marginTop: 16, width: '100%' }} onPress={() => nav.push('postJob')} />
        </View>
      </View>
    );
  }

  const activeQuotes = liveQuotes.filter(
    q => q.status === 'SUBMITTED' || q.status === 'UPDATED',
  );
  const lowestSelectableQuoteId = activeQuotes.reduce<string | null>((bestId, q) => {
    if (!q.latestVersion?.totalKobo) return bestId;
    if (!bestId) return q.id;
    const bestQuote = activeQuotes.find(x => x.id === bestId);
    if (!bestQuote?.latestVersion?.totalKobo) return q.id;
    try {
      return BigInt(q.latestVersion.totalKobo) < BigInt(bestQuote.latestVersion.totalKobo)
        ? q.id
        : bestId;
    } catch {
      return bestId;
    }
  }, null);
  const closedCompetingQuotes = liveQuotes.filter(q => q.status === 'DECLINED');
  const heroTitle = request?.title || activeJob?.request.title || 'Job Details';
  const heroCategory =
    request?.category.name.split('&')[0].trim() ||
    activeJob?.request.category.name.split('&')[0].trim() ||
    'Service';
  const heroArea = request?.area.name || activeJob?.serviceAddress.area.name || 'Ibadan';
  const badgeText = activeJob
    ? compactJobBadge(activeJob.status)
    : request?.status === 'CANCELLED'
    ? 'CANCELLED'
    : request?.status === 'EXPIRED'
    ? 'EXPIRED'
    : `${activeQuotes.length} QUOTE${activeQuotes.length === 1 ? '' : 'S'}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <CurvedHero
        title="Job Details"
        subtitle={`${heroCategory} · ${heroArea}`}
        onBack={nav.pop}
        bottomPad={16}
        right={
          <TouchableOpacity
            onPress={loadData}
            style={{
              backgroundColor: activeJob ? 'rgba(59,130,246,0.3)' : 'rgba(29,185,84,0.24)',
              borderRadius: 16,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>
              {badgeText}
            </Text>
          </TouchableOpacity>
        }
      >
        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 10 }}>
          {heroTitle}
        </Text>
      </CurvedHero>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        <View style={{ paddingHorizontal: 20 }}>
          {errorMsg && (
            <View
              style={{
                backgroundColor: '#FEF2F2',
                borderWidth: 1,
                borderColor: '#FCA5A5',
                borderRadius: 16,
                padding: 13,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12.5 }}>
                ⚠ {errorMsg}
              </Text>
            </View>
          )}
          {infoBanner && (
            <View
              style={{
                backgroundColor: '#EFF6FF',
                borderWidth: 1,
                borderColor: '#BFDBFE',
                borderRadius: 16,
                padding: 13,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5, lineHeight: 18 }}>
                {infoBanner}
              </Text>
            </View>
          )}

          {!activeJob ? (
            <>
              <View style={{ backgroundColor: '#EEF2FF', borderRadius: 16, padding: 12, marginBottom: 14, ...shadow }}>
                <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12.5 }}>
                  ⚖️ Compare quotations below. Selecting a quote locks the scope and price into an agreement and closes competing quotes.
                </Text>
              </View>

              {liveQuotes.length === 0 ? (
                <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 22, alignItems: 'center', marginBottom: 14, ...shadow }}>
                  <Text style={{ fontSize: 36 }}>⏳</Text>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                    Waiting for artisan quotes
                  </Text>
                  <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                    Matching approved {heroCategory.toLowerCase()} artisans in {heroArea} can see your request (with your exact address hidden) and send itemized quotes here.
                  </Muted>
                  <Btn title="↻ Refresh quotes" kind="outline" small style={{ marginTop: 14 }} onPress={loadData} />
                </View>
              ) : (
                liveQuotes.map(q => {
                  const latest = q.latestVersion;
                  const selectable =
                    (q.status === 'SUBMITTED' || q.status === 'UPDATED') &&
                    request?.status !== 'CANCELLED' &&
                    request?.status !== 'EXPIRED';
                  const isBusy = selectingId === q.id;
                  return (
                    <View
                      key={q.id}
                      style={{
                        backgroundColor: '#fff',
                        borderRadius: 22,
                        padding: 16,
                        marginBottom: 14,
                        opacity: selectable ? 1 : 0.7,
                        ...shadow,
                      }}
                    >
                      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Row style={{ flex: 1, marginRight: 8 }}>
                          <Avatar
                            initials={initialsFrom(q.artisan.displayName)}
                            photoUrl={q.artisan.photoUrl}
                            size={46}
                          />
                          <View style={{ marginLeft: 10, flex: 1 }}>
                            <Row style={{ alignItems: 'center' }}>
                              <Text
                                style={{ fontWeight: '800', color: colors.navy, fontSize: 15 }}
                                numberOfLines={1}
                              >
                                {q.artisan.displayName}
                              </Text>
                            </Row>
                            <Row style={{ marginTop: 2 }}>
                              <Stars rating={q.artisan.ratingAvg || 5} count={q.artisan.ratingCount || 0} />
                              {q.artisan.approved && (
                                <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 11, marginLeft: 6 }}>
                                  ✓ Verified
                                </Text>
                              )}
                            </Row>
                          </View>
                        </Row>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: colors.navy, fontSize: 20, fontWeight: '800' }}>
                            {formatKobo(latest?.totalKobo)}
                          </Text>
                          <Row style={{ marginTop: 3 }}>
                            <Badge text={`v${q.currentVersion}`} color={colors.blue} />
                            {q.id === lowestSelectableQuoteId && selectable && (
                              <View style={{ marginLeft: 4 }}>
                                <Badge text="Lowest" color={colors.green} />
                              </View>
                            )}
                            {!selectable && (
                              <View style={{ marginLeft: 4 }}>
                                <Badge text={q.status} color={colors.muted} />
                              </View>
                            )}
                          </Row>
                        </View>
                      </Row>

                      <Row style={{ marginTop: 12, flexWrap: 'wrap' }}>
                        <View style={{ backgroundColor: '#DBEAFE', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
                          <Text style={{ color: '#1D4ED8', fontSize: 11, fontWeight: '700' }}>
                            {latest?.breakdown?.materialsIncluded ? '✓ Materials included' : 'Labour only'}
                          </Text>
                        </View>
                        {latest?.estimatedDays ? (
                          <View style={{ backgroundColor: '#EDE9FE', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
                            <Text style={{ color: colors.purple, fontSize: 11, fontWeight: '700' }}>
                              ⏱ {latest.estimatedDays} day{latest.estimatedDays === 1 ? '' : 's'}
                            </Text>
                          </View>
                        ) : null}
                        {latest?.breakdown ? (
                          <View style={{ backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, marginBottom: 4 }}>
                            <Text style={{ color: colors.navy, fontSize: 11, fontWeight: '700' }}>
                              Labour {formatKobo(latest.breakdown.labourKobo)} · Mats {formatKobo(latest.breakdown.materialsKobo)}
                            </Text>
                          </View>
                        ) : null}
                        {latest?.needsInspection && (
                          <View style={{ backgroundColor: '#FEF3C7', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginBottom: 4 }}>
                            <Text style={{ color: '#B45309', fontSize: 11, fontWeight: '700' }}>
                              🔍 Inspection first
                              {latest.inspectionFeeKobo
                                ? ` (${formatKobo(latest.inspectionFeeKobo)})`
                                : ''}
                            </Text>
                          </View>
                        )}
                      </Row>

                      {latest?.scope ? (
                        <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10, marginTop: 8 }}>
                          <Text style={{ color: colors.navy, fontSize: 12.5, lineHeight: 18 }}>
                            {latest.scope}
                          </Text>
                          {latest.exclusions ? (
                            <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 5 }}>
                              Excludes: {latest.exclusions}
                            </Text>
                          ) : null}
                          {latest.reason ? (
                            <Text style={{ color: colors.purple, fontSize: 11.5, fontWeight: '700', marginTop: 5 }}>
                              Revision note (v{q.currentVersion}): {latest.reason}
                            </Text>
                          ) : null}
                          {q.versions.length > 1 && (
                            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>
                              History:{' '}
                              {q.versions
                                .slice(1)
                                .map(pv => `v${pv.version} (${formatKobo(pv.totalKobo)})`)
                                .join(' · ')}
                            </Text>
                          )}
                        </View>
                      ) : null}

                      {confirmingQuoteId === q.id && selectable ? (
                        <View style={{ marginTop: 12, backgroundColor: '#F0FDF4', borderRadius: 14, padding: 12, borderWidth: 1.5, borderColor: colors.green }}>
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5 }}>
                            Confirm Agreement Summary
                          </Text>
                          <Text style={{ color: colors.navy, fontSize: 12, marginTop: 4, lineHeight: 17 }}>
                            Artisan: <Text style={{ fontWeight: '800' }}>{q.artisan.displayName}</Text> · Total:{' '}
                            <Text style={{ fontWeight: '800' }}>{formatKobo(latest?.totalKobo)}</Text> (v{q.currentVersion}).{'\n'}
                            Selecting locks this scope & price, closes competing quotes, and shares your exact service address only with {q.artisan.displayName}.
                          </Text>
                          <Row style={{ marginTop: 10 }}>
                            <Btn
                              title="Cancel"
                              kind="outline"
                              small
                              style={{ flex: 1, marginRight: 8 }}
                              onPress={() => setConfirmingQuoteId(null)}
                            />
                            <Btn
                              title={isBusy ? 'Locking…' : '✓ Confirm & lock'}
                              small
                              style={{ flex: 1.6 }}
                              onPress={() => handleSelectQuote(q)}
                            />
                          </Row>
                        </View>
                      ) : (
                        <Row style={{ marginTop: 14 }}>
                          <Btn
                            title="💬 Ask"
                            kind="outline"
                            small
                            style={{ flex: 1, marginRight: 8 }}
                            onPress={() => nav.push('chat', { who: q.artisan.displayName })}
                          />
                          {selectable && (
                            <Btn
                              title="Select quote"
                              small
                              style={{ flex: 1.5, opacity: selectingId && !isBusy ? 0.5 : 1 }}
                              onPress={() => setConfirmingQuoteId(q.id)}
                            />
                          )}
                        </Row>
                      )}
                    </View>
                  );
                })
              )}

              {request &&
                (request.status === 'OPEN_FOR_QUOTES' ||
                  request.status === 'QUOTES_RECEIVED') && (
                  <Btn
                    title={cancelling ? 'Cancelling request…' : 'Cancel job request'}
                    kind="ghost"
                    style={{ marginTop: 6 }}
                    onPress={handleCancelRequest}
                  />
                )}
            </>
          ) : (
            <>
              {/* Accepted agreement card */}
              <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 14, borderWidth: 2, borderColor: colors.green, ...shadow }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge text="✓ QUOTE LOCKED" color={colors.greenDark} />
                  <Text style={{ color: colors.navy, fontSize: 20, fontWeight: '800' }}>
                    {formatKobo(activeJob.agreedTotalKobo)}
                  </Text>
                </Row>
                <Row style={{ marginTop: 12 }}>
                  <Avatar
                    initials={initialsFrom(activeJob.artisan.displayName)}
                    photoUrl={activeJob.artisan.photoUrl}
                    size={44}
                  />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5 }}>
                      {activeJob.artisan.displayName}
                    </Text>
                    <Muted>
                      Status: {prettyJobStatus(activeJob.status)}
                    </Muted>
                    <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '600', marginTop: 2 }}>
                      📍 {activeJob.serviceAddress.addressLine} ({activeJob.serviceAddress.area.name})
                    </Text>
                  </View>
                </Row>
                <View style={{ backgroundColor: '#F0FDF4', borderRadius: 12, padding: 10, marginTop: 12 }}>
                  <Text style={{ color: colors.greenDark, fontSize: 12, fontWeight: '600' }}>
                    🔒 Accepted price is locked and protected. Exact address is now shared only with {activeJob.artisan.displayName}. Any extra work requires your written Change Order approval.
                  </Text>
                </View>
              </View>

              {/* Change Orders card (approve / reject counter-party proposals) */}
              {activeJob.changeOrders.length > 0 && (
                <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 15, marginBottom: 14, borderWidth: 1.5, borderColor: '#FDE68A', ...shadow }}>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14.5, marginBottom: 8 }}>
                    Scope & Price Change Orders ({activeJob.changeOrders.length})
                  </Text>
                  {activeJob.changeOrders.map(co => {
                    const formattedDelta = formatSignedDeltaKobo(co.deltaKobo);
                    const canRespond =
                      co.status === 'PENDING' && co.proposedById !== session.id;
                    const busy = jobActionBusy === co.id;
                    return (
                      <View
                        key={co.id}
                        style={{
                          backgroundColor: '#FFFBEB',
                          borderRadius: 14,
                          padding: 12,
                          marginBottom: 8,
                          borderWidth: 1,
                          borderColor: '#FDE68A',
                        }}
                      >
                        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14 }}>
                            {formattedDelta}
                          </Text>
                          <Badge
                            text={co.status}
                            color={
                              co.status === 'APPROVED'
                                ? colors.greenDark
                                : co.status === 'REJECTED'
                                ? colors.danger
                                : colors.warn
                            }
                          />
                        </Row>
                        <Text style={{ color: colors.navy, fontSize: 13, marginTop: 5 }}>
                          {co.description}
                        </Text>
                        {co.reason ? (
                          <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 3 }}>
                            Reason: {co.reason}
                          </Text>
                        ) : null}
                        {canRespond && (
                          <Row style={{ marginTop: 10 }}>
                            <Btn
                              title={busy ? 'Saving…' : 'Reject'}
                              kind="outline"
                              small
                              style={{ flex: 1, marginRight: 8 }}
                              onPress={() => handleRespondChangeOrder(co.id, 'REJECT')}
                            />
                            <Btn
                              title={busy ? 'Approving…' : `Approve (${formattedDelta})`}
                              small
                              style={{ flex: 1.4 }}
                              onPress={() => handleRespondChangeOrder(co.id, 'APPROVE')}
                            />
                          </Row>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Completion evidence & Customer Confirmation */}
              {(activeJob.status === 'COMPLETION_SUBMITTED' ||
                activeJob.status === 'COMPLETED' ||
                activeJob.status === 'CLOSED') && (
                <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 15, marginBottom: 14, borderWidth: 1.5, borderColor: activeJob.status === 'COMPLETED' || activeJob.status === 'CLOSED' ? colors.green : colors.blue, ...shadow }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14.5 }}>
                      {activeJob.status === 'COMPLETED' || activeJob.status === 'CLOSED'
                        ? '✓ Job Confirmed Complete'
                        : '📸 Artisan Submitted Completion'}
                    </Text>
                    <Badge
                      text={activeJob.status === 'COMPLETED' || activeJob.status === 'CLOSED' ? 'DONE' : 'ACTION NEEDED'}
                      color={activeJob.status === 'COMPLETED' || activeJob.status === 'CLOSED' ? colors.greenDark : colors.blue}
                    />
                  </Row>
                  {activeJob.completionNote ? (
                    <Text style={{ color: colors.navy, fontSize: 13, lineHeight: 19, marginBottom: 8 }}>
                      "{activeJob.completionNote}"
                    </Text>
                  ) : null}
                  {activeJob.completionMedia.length > 0 && (
                    <Row style={{ flexWrap: 'wrap', marginBottom: 10 }}>
                      {activeJob.completionMedia.map(m => (
                        <View
                          key={m.mediaAssetId}
                          style={{
                            width: '47%',
                            height: 105,
                            marginRight: '3%',
                            marginBottom: 8,
                            borderRadius: 14,
                            overflow: 'hidden',
                            backgroundColor: '#EEF2FF',
                          }}
                        >
                          <Image
                            source={{ uri: resolveMediaUrl(m.signedUrl || m.url) || m.url }}
                            style={{ width: '100%', height: '100%' }}
                          />
                        </View>
                      ))}
                    </Row>
                  )}
                  {activeJob.status === 'COMPLETION_SUBMITTED' ? (
                    <Btn
                      title={
                        jobActionBusy === 'confirm_complete'
                          ? 'Confirming completion…'
                          : '✓ Confirm work completed'
                      }
                      onPress={handleConfirmCompletion}
                    />
                  ) : activeJob.review ? (
                    <View style={{ backgroundColor: '#F0FDF4', borderRadius: 12, padding: 11, borderWidth: 1, borderColor: '#BBF7D0' }}>
                      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 13 }}>
                          ✓ Your verified review
                        </Text>
                        <Stars rating={activeJob.review.rating} />
                      </Row>
                      {activeJob.review.comment ? (
                        <Text style={{ color: colors.navy, fontSize: 12.5, marginTop: 4 }}>
                          "{activeJob.review.comment}"
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    <Btn
                      title="★ Rate & review artisan"
                      kind="outline"
                      onPress={() =>
                        nav.push('review', {
                          jobId: activeJob.id,
                          artisanId: activeJob.artisan.id,
                          artisanName: activeJob.artisan.displayName,
                          artisanPhotoUrl: activeJob.artisan.photoUrl,
                          jobTitle: activeJob.request.title,
                        })
                      }
                    />
                  )}
                </View>
              )}

              {/* Competing quotes closed indicator */}
              {closedCompetingQuotes.length > 0 && (
                <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 14, ...shadow }}>
                  <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, marginBottom: 8 }}>
                    Competing quotes closed ({closedCompetingQuotes.length})
                  </Text>
                  {closedCompetingQuotes.map(cq => (
                    <Row
                      key={cq.id}
                      style={{
                        justifyContent: 'space-between',
                        paddingVertical: 6,
                        borderTopWidth: 1,
                        borderTopColor: '#F1F5F9',
                      }}
                    >
                      <Text style={{ color: colors.muted, fontSize: 12.5, fontWeight: '600' }}>
                        {cq.artisan.displayName} ({formatKobo(cq.latestVersion?.totalKobo)})
                      </Text>
                      <Badge text="DECLINED" color={colors.muted} />
                    </Row>
                  ))}
                </View>
              )}

              {/* Timeline card */}
              <View style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 14, ...shadow }}>
                <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15.5, marginBottom: 12 }}>
                  Job progress
                </Text>
                <Timeline
                  steps={[
                    'Request posted',
                    'Quote selected',
                    'Artisan confirmed',
                    'Scheduled',
                    'In progress',
                    'Completion submitted',
                    'Confirmed & reviewed',
                  ]}
                  current={jobTimelineStep(activeJob.status)}
                />

                {activeJob.events.length > 0 && (
                  <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                    <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800', marginBottom: 6 }}>
                      AUDIT TRAIL ({activeJob.events.length} EVENT{activeJob.events.length === 1 ? '' : 'S'})
                    </Text>
                    {activeJob.events.map(ev => (
                      <Text key={ev.id} style={{ color: colors.navy, fontSize: 12, marginBottom: 3 }}>
                        • <Text style={{ fontWeight: '700' }}>{prettyJobStatus(ev.toStatus)}</Text>
                        {ev.note ? ` — ${ev.note}` : ''}
                      </Text>
                    ))}
                  </View>
                )}
              </View>

              <Row style={{ marginBottom: 10 }}>
                <Btn
                  title="💬 Message"
                  kind="outline"
                  style={{ flex: 1, marginRight: 10 }}
                  onPress={() =>
                    nav.push('chat', {
                      jobId: activeJob.id,
                      who: activeJob.artisan.displayName,
                    })
                  }
                />
                <Btn
                  title="↻ Refresh status"
                  style={{ flex: 1.2 }}
                  onPress={loadData}
                />
              </Row>

              {['AWAITING_ARTISAN_CONFIRMATION', 'CONFIRMED', 'SCHEDULED'].includes(
                activeJob.status,
              ) && (
                <Btn
                  title={
                    jobActionBusy === 'cancel_job' ? 'Cancelling job…' : 'Cancel booking'
                  }
                  kind="ghost"
                  style={{ marginBottom: 6 }}
                  onPress={handleCancelJob}
                />
              )}

              {/* Live Disputes on this job */}
              {(activeJob.disputes ?? []).length > 0 && (
                <View style={{ backgroundColor: '#FEF2F2', borderRadius: 20, padding: 15, marginBottom: 14, borderWidth: 1.5, borderColor: '#FECACA', ...shadow }}>
                  <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 14.5, marginBottom: 8 }}>
                    ⚖️ Dispute Case ({activeJob.disputes!.length})
                  </Text>
                  {activeJob.disputes!.map(d => {
                    const isOpener = d.openedById === session.id;
                    const canRespond =
                      !isOpener &&
                      !d.respondedAt &&
                      (d.status === 'OPEN' || d.status === 'UNDER_REVIEW');
                    return (
                      <View
                        key={d.id}
                        style={{
                          backgroundColor: '#fff',
                          borderRadius: 14,
                          padding: 12,
                          marginBottom: 8,
                          borderWidth: 1,
                          borderColor: '#FEE2E2',
                        }}
                      >
                        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 13.5, flex: 1, marginRight: 8 }}>
                            {d.reason}
                          </Text>
                          <Badge
                            text={d.status.replace(/_/g, ' ')}
                            color={
                              d.status === 'RESOLVED'
                                ? colors.greenDark
                                : d.status === 'UNDER_REVIEW'
                                ? colors.warn
                                : colors.danger
                            }
                          />
                        </Row>
                        <Text style={{ color: colors.navy, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>
                          {d.description}
                        </Text>
                        {d.evidenceMedia.length > 0 && (
                          <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
                            {d.evidenceMedia.map(m => (
                              <View
                                key={m.mediaAssetId}
                                style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', marginRight: 8, marginBottom: 6, backgroundColor: '#F1F5F9' }}
                              >
                                <Image
                                  source={{ uri: resolveMediaUrl(m.signedUrl || m.url) || m.url }}
                                  style={{ width: '100%', height: '100%' }}
                                />
                              </View>
                            ))}
                          </Row>
                        )}
                        {d.responseText ? (
                          <View style={{ marginTop: 8, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
                            <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11 }}>
                              COUNTER-PARTY RESPONSE
                            </Text>
                            <Text style={{ color: colors.navy, fontSize: 12.5, marginTop: 3 }}>
                              "{d.responseText}"
                            </Text>
                          </View>
                        ) : null}
                        {d.outcome ? (
                          <View style={{ marginTop: 8, backgroundColor: '#F0FDF4', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#BBF7D0' }}>
                            <Text style={{ color: colors.greenDark, fontWeight: '800', fontSize: 11 }}>
                              ADMIN RESOLUTION
                            </Text>
                            <Text style={{ color: colors.navy, fontSize: 12.5, marginTop: 3 }}>
                              {d.outcome}
                            </Text>
                          </View>
                        ) : null}
                        {canRespond && (
                          <View style={{ marginTop: 10 }}>
                            <Text style={{ color: colors.navy, fontWeight: '700', fontSize: 12, marginBottom: 4 }}>
                              Submit your response for admin review
                            </Text>
                            <TextInput
                              value={disputeReplyText}
                              onChangeText={setDisputeReplyText}
                              placeholder="Explain your side clearly (min 5 characters)…"
                              placeholderTextColor="#94A3B8"
                              multiline
                              style={{
                                backgroundColor: '#F8FAFC',
                                borderRadius: 10,
                                borderWidth: 1,
                                borderColor: colors.border,
                                padding: 10,
                                color: colors.navy,
                                fontSize: 12.5,
                                marginBottom: 8,
                              }}
                            />
                            <Btn
                              title={
                                jobActionBusy === `respond_${d.id}`
                                  ? 'Submitting response…'
                                  : 'Submit response'
                              }
                              small
                              onPress={() => handleRespondDispute(d.id)}
                            />
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Dispute / report accordion (only when eligible & no active dispute) */}
              {['IN_PROGRESS', 'COMPLETION_SUBMITTED', 'COMPLETED'].includes(activeJob.status) &&
                !(activeJob.disputes ?? []).some(
                  d => d.status === 'OPEN' || d.status === 'UNDER_REVIEW',
                ) && (
                  <>
                    <TouchableOpacity onPress={() => setDisputeOpen(!disputeOpen)} style={{ alignItems: 'center', paddingVertical: 8 }}>
                      <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 13 }}>
                        {disputeOpen ? 'Hide report form ▲' : '⚖️ Report a problem / open dispute'}
                      </Text>
                    </TouchableOpacity>
                    {disputeOpen && (
                      <View style={{ backgroundColor: '#FEF2F2', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FECACA', marginTop: 4 }}>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 14, marginBottom: 8 }}>What went wrong?</Text>
                        <Row style={{ flexWrap: 'wrap', marginBottom: 10 }}>
                          {['Work differs from scope', 'Artisan did not attend', 'Unexpected charges', 'Damage / safety'].map(r => (
                            <View key={r} style={{ marginBottom: 6 }}>
                              <Chip label={r} active={disputeReason === r} onPress={() => setDisputeReason(r)} />
                            </View>
                          ))}
                        </Row>
                        <TextInput
                          value={disputeDesc}
                          onChangeText={setDisputeDesc}
                          placeholder="Describe the issue in detail (min 10 characters)…"
                          placeholderTextColor="#94A3B8"
                          multiline
                          numberOfLines={3}
                          style={{
                            backgroundColor: '#fff',
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: '#FECACA',
                            padding: 10,
                            color: colors.navy,
                            fontSize: 12.5,
                            minHeight: 72,
                            textAlignVertical: 'top',
                            marginBottom: 10,
                          }}
                        />
                        <Row style={{ flexWrap: 'wrap', marginBottom: 10 }}>
                          {disputeEvidence.map((p, idx) => (
                            <TouchableOpacity
                              key={p.id}
                              onPress={() =>
                                setDisputeEvidence(prev => prev.filter((_, i) => i !== idx))
                              }
                              style={{ width: 56, height: 56, borderRadius: 10, overflow: 'hidden', marginRight: 8, marginBottom: 6, backgroundColor: '#fff' }}
                            >
                              <Image
                                source={{ uri: resolveMediaUrl(p.previewUrl) || p.previewUrl }}
                                style={{ width: '100%', height: '100%' }}
                              />
                            </TouchableOpacity>
                          ))}
                          {disputeEvidence.length < 6 && (
                            <TouchableOpacity
                              disabled={disputeUploading}
                              onPress={handleAddDisputePhoto}
                              style={{
                                height: 56,
                                paddingHorizontal: 12,
                                borderRadius: 10,
                                borderWidth: 1.5,
                                borderStyle: 'dashed',
                                borderColor: colors.danger,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#fff',
                              }}
                            >
                              <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 11.5 }}>
                                {disputeUploading ? 'Uploading…' : '📷 + Evidence photo'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </Row>
                        <Btn
                          title={
                            jobActionBusy === 'open_dispute'
                              ? 'Submitting dispute…'
                              : 'Submit dispute to support'
                          }
                          kind="danger"
                          small
                          onPress={handleOpenDispute}
                        />
                      </View>
                    )}
                  </>
                )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================
   4. REVIEW SCREEN (LIVE VERIFIED REVIEWS API)
   ============================================================ */

export function Review({
  nav,
  params,
}: {
  nav: Nav;
  params?: {
    jobId?: string;
    artisanId?: string;
    artisanName?: string;
    artisanPhotoUrl?: string | null;
    jobTitle?: string;
  };
}) {
  const jobId = params?.jobId || '';
  const artisanId = params?.artisanId || '';
  const artisanName = params?.artisanName || 'Artisan';
  const jobTitle = params?.jobTitle || 'Completed job';

  const [r, setR] = useState(5);
  const [tags, setTags] = useState<string[]>(['On time', 'Neat work']);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedStats, setSubmittedStats] = useState<{
    ratingAvg: number;
    ratingCount: number;
  } | null>(null);

  const labels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent!'];
  const allTags = ['On time', 'Neat work', 'Fair price', 'Polite', 'Great communication'];
  const toggleTag = (t: string) =>
    setTags(prev => (prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]));

  const handleSubmit = async () => {
    if (submitting) return;
    if (!jobId) {
      setErrorMsg('Missing completed job reference. Open a completed job from My Jobs to review.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await reviewsApi.submit(jobId, {
        rating: r,
        tags,
        comment: text.trim() || undefined,
      });
      setSubmittedStats({
        ratingAvg: res.artisanStats.ratingAvg,
        ratingCount: res.artisanStats.ratingCount,
      });
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <CurvedHero title="Rate Your Artisan" subtitle={jobTitle} onBack={nav.pop} bottomPad={18} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 30 }}>
        {submittedStats ? (
          <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 24, padding: 22, alignItems: 'center', ...shadow }}>
            <Text style={{ fontSize: 44 }}>🎉</Text>
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 20, marginTop: 10 }}>
              Verified review published!
            </Text>
            <Muted style={{ textAlign: 'center', marginTop: 6 }}>
              Thank you for rating {artisanName}. Their live reputation is now{' '}
              ★ {submittedStats.ratingAvg.toFixed(1)} ({submittedStats.ratingCount} verified review
              {submittedStats.ratingCount === 1 ? '' : 's'}).
            </Muted>
            {artisanId ? (
              <Btn
                title={`View ${artisanName}'s profile`}
                style={{ alignSelf: 'stretch', marginTop: 18 }}
                onPress={() => nav.push('artisanDetail', { id: artisanId })}
              />
            ) : null}
            <Btn
              title="Back to Home"
              kind="outline"
              style={{ alignSelf: 'stretch', marginTop: 10 }}
              onPress={() => nav.reset('customerTabs')}
            />
          </View>
        ) : (
          <View style={{ marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 24, padding: 20, alignItems: 'center', ...shadow }}>
            <Avatar
              initials={initialsFrom(artisanName)}
              photoUrl={params?.artisanPhotoUrl}
              size={76}
            />
            <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 19, marginTop: 10 }}>
              {artisanName}
            </Text>
            <Muted>How was your experience?</Muted>

            {errorMsg && (
              <View style={{ alignSelf: 'stretch', backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 12, padding: 10, marginTop: 12 }}>
                <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>
                  ⚠ {errorMsg}
                </Text>
              </View>
            )}

            <Row style={{ marginTop: 16 }}>
              {[1, 2, 3, 4, 5].map(i => (
                <TouchableOpacity key={i} onPress={() => setR(i)} style={{ paddingHorizontal: 4 }}>
                  <Text style={{ fontSize: 40, color: i <= r ? colors.warn : '#E2E8F0' }}>★</Text>
                </TouchableOpacity>
              ))}
            </Row>
            <Badge text={labels[r]} color={r >= 4 ? colors.greenDark : colors.warn} />

            <Text style={{ alignSelf: 'flex-start', color: colors.navy, fontWeight: '800', fontSize: 13.5, marginTop: 18, marginBottom: 8 }}>
              What stood out?
            </Text>
            <Row style={{ flexWrap: 'wrap', alignSelf: 'stretch' }}>
              {allTags.map(t => (
                <View key={t} style={{ marginBottom: 8 }}>
                  <Chip label={t} active={tags.includes(t)} onPress={() => toggleTag(t)} />
                </View>
              ))}
            </Row>

            <Text style={{ alignSelf: 'flex-start', color: colors.navy, fontWeight: '800', fontSize: 13.5, marginTop: 10, marginBottom: 6 }}>
              Written feedback (optional)
            </Text>
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              placeholder="Share details that help other Ibadan homeowners…"
              placeholderTextColor="#94A3B8"
              style={{
                alignSelf: 'stretch',
                borderWidth: 1.5,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 12,
                minHeight: 84,
                color: colors.navy,
                marginBottom: 18,
              }}
            />

            <Btn
              title={submitting ? 'Publishing review…' : 'Submit verified review'}
              style={{ alignSelf: 'stretch', opacity: submitting ? 0.65 : 1 }}
              onPress={handleSubmit}
            />
            <Muted style={{ textAlign: 'center', marginTop: 8, fontSize: 11.5 }}>
              Only customers on completed jobs can leave a verified review — once per job.
            </Muted>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* ============================================================
   5. MESSAGES INBOX & LIVE JOB-LINKED CHAT
   ============================================================ */

function formatChatTime(iso: string): string {
  try {
    const d = new Date(iso);
    const diffMs = Date.now() - d.getTime();
    if (diffMs < 60_000) return 'Just now';
    if (diffMs < 24 * 3600 * 1000) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
  } catch {
    return '';
  }
}

export function Messages({ nav, onBack }: { nav: Nav; onBack?: () => void }) {
  const [filter, setFilter] = useState<'All' | 'Active' | 'Completed'>('All');
  const [search, setSearch] = useState('');
  const [threads, setThreads] = useState<ApiConversation[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadInbox = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await messagesApi.listConversations();
      setThreads(res.conversations);
      setTotalUnread(res.totalUnread);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not load conversations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, []);

  const list = threads.filter(t => {
    const isCompleted = ['COMPLETED', 'CLOSED', 'CANCELLED'].includes(t.jobStatus);
    if (filter === 'Active' && isCompleted) return false;
    if (filter === 'Completed' && !isCompleted) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      t.counterpart.name.toLowerCase().includes(q) ||
      t.jobTitle.toLowerCase().includes(q) ||
      t.area.name.toLowerCase().includes(q)
    );
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <CurvedHero
        title="Messages"
        subtitle="Job-linked conversations"
        onBack={onBack}
        bottomPad={16}
        right={
          <Row>
            <TouchableOpacity
              onPress={loadInbox}
              style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6 }}
            >
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>↻</Text>
            </TouchableOpacity>
            {totalUnread > 0 && (
              <View style={{ backgroundColor: colors.green, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11.5 }}>
                  {totalUnread} unread
                </Text>
              </View>
            )}
          </Row>
        }
      >
        <Row style={{ backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 3, marginTop: 14 }}>
          <Text style={{ marginRight: 8 }}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations or jobs…"
            placeholderTextColor="#9CA3AF"
            style={{ flex: 1, paddingVertical: 10, color: colors.navy, outlineStyle: 'none' } as any}
          />
        </Row>
      </CurvedHero>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}>
          {(['All', 'Active', 'Completed'] as const).map(f => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
          {errorMsg && (
            <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 16, padding: 14, marginBottom: 12 }}>
              <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>⚠ {errorMsg}</Text>
              <TouchableOpacity onPress={loadInbox} style={{ marginTop: 6 }}>
                <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 12.5 }}>↻ Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {loading ? (
            <ActivityIndicator color={colors.green} style={{ marginVertical: 28 }} />
          ) : list.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 12, ...shadow }}>
              <Text style={{ fontSize: 36 }}>💬</Text>
              <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 16, marginTop: 8 }}>
                No conversations yet
              </Text>
              <Muted style={{ textAlign: 'center', marginTop: 4 }}>
                Once a quotation is selected into a booking, your private job-linked chat with live status milestones opens here automatically.
              </Muted>
            </View>
          ) : (
            list.map(t => {
              const previewText = t.lastMessage
                ? t.lastMessage.type === 'SYSTEM'
                  ? `🔔 ${t.lastMessage.body}`
                  : t.lastMessage.body
                : 'Tap to start messaging about this job';
              return (
                <TouchableOpacity
                  key={t.jobId}
                  activeOpacity={0.9}
                  onPress={() =>
                    nav.push('chat', { jobId: t.jobId, who: t.counterpart.name })
                  }
                  style={{ backgroundColor: '#fff', borderRadius: 20, padding: 14, marginBottom: 12, ...shadow }}
                >
                  <Row style={{ alignItems: 'flex-start' }}>
                    <Avatar
                      initials={initialsFrom(t.counterpart.name)}
                      photoUrl={t.counterpart.photoUrl}
                      size={50}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 15, flex: 1, marginRight: 8 }} numberOfLines={1}>
                          {t.counterpart.name}
                        </Text>
                        <Text style={{ color: t.unreadCount ? colors.green : colors.muted, fontSize: 11.5, fontWeight: t.unreadCount ? '800' : '500' }}>
                          {formatChatTime(t.lastActivityAt)}
                        </Text>
                      </Row>
                      <Row style={{ marginTop: 3, marginBottom: 4, flexWrap: 'wrap' }}>
                        <Badge text={t.jobTitle} color={colors.blue} />
                        <View style={{ width: 6 }} />
                        <Badge text={compactJobBadge(t.jobStatus)} color={t.canSend ? colors.greenDark : colors.muted} />
                      </Row>
                      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text
                          style={{
                            flex: 1,
                            color: t.unreadCount ? colors.navy : colors.muted,
                            fontWeight: t.unreadCount ? '700' : '400',
                            fontSize: 13,
                            marginRight: 8,
                          }}
                          numberOfLines={1}
                        >
                          {previewText}
                        </Text>
                        {t.unreadCount > 0 && (
                          <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{t.unreadCount}</Text>
                          </View>
                        )}
                      </Row>
                    </View>
                  </Row>
                </TouchableOpacity>
              );
            })
          )}

          <View style={{ backgroundColor: '#EEF2FF', borderRadius: 14, padding: 12, marginTop: 4 }}>
            <Text style={{ color: colors.navy, fontSize: 12 }}>
              🛡️ Keep conversations and scope agreements inside handygo for dispute protection.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function Chat({
  nav,
  params,
}: {
  nav: Nav;
  params?: { jobId?: string; who?: string };
}) {
  const jobId = params?.jobId || '';
  const fallbackWho = params?.who || 'Conversation';
  const [jobCtx, setJobCtx] = useState<ApiChatJobContext | null>(null);
  const [msgs, setMsgs] = useState<ApiMessage[]>([]);
  const [loading, setLoading] = useState(Boolean(jobId));
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<any>(null);
  const pollInFlightRef = useRef(false);
  const appActiveRef = useRef(true);
  const pendingClientMsgIdRef = useRef<string | null>(null);

  const loadThread = async (silent = false) => {
    if (!jobId) return;
    if (silent && (pollInFlightRef.current || !appActiveRef.current)) return;
    pollInFlightRef.current = true;
    if (!silent) setLoading(true);
    try {
      const res = await messagesApi.listForJob(jobId, { limit: 100 });
      setJobCtx(res.job);
      setMsgs(prev => {
        const byId = new Map<string, ApiMessage>();
        for (const m of res.messages) byId.set(m.id, m);
        // Preserve exact chronological order from backend response
        if (prev.length === res.messages.length && prev.every((m, idx) => m.id === res.messages[idx]?.id && m.readAt === res.messages[idx]?.readAt)) {
          return prev;
        }
        return Array.from(byId.values());
      });
      if (!silent) setErrorMsg(null);
    } catch (e: any) {
      if (!silent) setErrorMsg(e?.message || 'Could not load conversation.');
    } finally {
      pollInFlightRef.current = false;
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    const sub = AppState.addEventListener('change', state => {
      appActiveRef.current = state === 'active';
      if (state === 'active') {
        void loadThread(true);
      }
    });
    loadThread(false);
    const timer = setInterval(() => {
      void loadThread(true);
    }, 4000);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [jobId]);

  const send = async (textOverride?: string) => {
    if (!jobId || sending) return;
    const body = (textOverride ?? draft).trim();
    if (!body) return;
    // Reuse a stable clientMessageId across retries of the same draft to prevent duplicates
    const clientMsgId = textOverride
      ? `qr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      : (pendingClientMsgIdRef.current ??= `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setSending(true);
    setErrorMsg(null);
    try {
      const created = await messagesApi.send(jobId, body, clientMsgId);
      setMsgs(prev => (prev.some(m => m.id === created.id) ? prev : [...prev, created]));
      if (!textOverride) {
        pendingClientMsgIdRef.current = null;
        setDraft('');
      }
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not send message. Tap Send to retry safely.');
      if (e?.status === 409) {
        pendingClientMsgIdRef.current = null;
        void loadThread(true);
      }
    } finally {
      setSending(false);
    }
  };

  if (!jobId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <CurvedHero title={fallbackWho} subtitle="Job-linked messaging" onBack={nav.pop} bottomPad={16} />
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 38 }}>🔒</Text>
          <Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17, marginTop: 10, textAlign: 'center' }}>
            Chat unlocks when a quote is accepted
          </Text>
          <Muted style={{ textAlign: 'center', marginTop: 6 }}>
            To protect customer privacy and keep agreements auditable, direct chat opens automatically as soon as a quote is locked into a booking.
          </Muted>
          <Btn title="Back" kind="outline" style={{ marginTop: 18, minWidth: 160 }} onPress={nav.pop} />
        </View>
      </View>
    );
  }

  const displayWho = jobCtx?.counterpart.name || fallbackWho;
  const initials = initialsFrom(displayWho);
  const canSend = jobCtx?.canSend ?? true;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Navy chat header */}
      <View style={{ backgroundColor: colors.navy, paddingHorizontal: 16, paddingVertical: 14, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <Row>
          <TouchableOpacity
            onPress={nav.pop}
            style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}
          >
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>←</Text>
          </TouchableOpacity>
          <Avatar initials={initials} photoUrl={jobCtx?.counterpart.photoUrl} size={38} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15.5 }} numberOfLines={1}>
              {displayWho}
            </Text>
            <Text style={{ color: '#86EFAC', fontSize: 11.5, fontWeight: '600' }}>
              {jobCtx ? compactJobBadge(jobCtx.status) : 'Loading…'}
            </Text>
          </View>
          {jobCtx && (
            <View style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}>
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>
                {formatKobo(jobCtx.agreedTotalKobo)}
              </Text>
            </View>
          )}
        </Row>
        {/* Pinned job context */}
        {jobCtx && (
          <View style={{ marginTop: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ color: '#E2E8F0', fontSize: 11.5, fontWeight: '600' }} numberOfLines={1}>
              🧰 Job: {jobCtx.title} · {jobCtx.areaName}
            </Text>
          </View>
        )}
      </View>

      {errorMsg && (
        <View style={{ marginHorizontal: 14, marginTop: 10, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 12, padding: 10 }}>
          <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>⚠ {errorMsg}</Text>
        </View>
      )}

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.green} size="large" />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: 16, paddingBottom: 12 }}
          showsVerticalScrollIndicator={false}
        >
          {msgs.length === 0 ? (
            <View style={{ alignSelf: 'center', backgroundColor: '#EEF2FF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginVertical: 16 }}>
              <Text style={{ color: colors.navy, fontSize: 12.5, textAlign: 'center' }}>
                Start chatting about your booking. Status updates will appear here inline.
              </Text>
            </View>
          ) : (
            msgs.map(m =>
              m.type === 'SYSTEM' ? (
                <View key={m.id} style={{ alignSelf: 'center', backgroundColor: '#E2E8F0', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 8, maxWidth: '92%' }}>
                  <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700', textAlign: 'center' }}>
                    🔔 {m.body}
                  </Text>
                </View>
              ) : (
                <View
                  key={m.id}
                  style={{
                    alignSelf: m.isMine ? 'flex-end' : 'flex-start',
                    maxWidth: '80%',
                    backgroundColor: m.isMine ? colors.navy : '#fff',
                    borderRadius: 18,
                    borderBottomRightRadius: m.isMine ? 4 : 18,
                    borderBottomLeftRadius: m.isMine ? 18 : 4,
                    paddingHorizontal: 13,
                    paddingVertical: 10,
                    marginBottom: 8,
                    ...(m.isMine ? {} : shadow),
                  }}
                >
                  <Text style={{ color: m.isMine ? '#fff' : colors.navy, fontSize: 13.5, lineHeight: 19 }}>
                    {m.body}
                  </Text>
                  <Text style={{ color: m.isMine ? '#94A3B8' : '#9CA3AF', fontSize: 10, marginTop: 4, textAlign: 'right' }}>
                    {formatChatTime(m.createdAt)}
                    {m.isMine ? (m.readAt ? ' ✓✓' : ' ✓') : ''}
                  </Text>
                </View>
              ),
            )
          )}
        </ScrollView>
      )}

      {canSend ? (
        <>
          {/* Quick replies */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 42 }} contentContainerStyle={{ paddingHorizontal: 14, alignItems: 'center' }}>
            {['See you at 10 AM!', 'Are you on your way?', 'Work looks great, thank you!'].map(qr => (
              <TouchableOpacity
                key={qr}
                disabled={sending}
                onPress={() => send(qr)}
                style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 6, marginRight: 8 }}
              >
                <Text style={{ color: colors.navy, fontSize: 11.5, fontWeight: '700' }}>{qr}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Working message composer */}
          <Row style={{ padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => send()}
              placeholder="Type a message…"
              placeholderTextColor="#9CA3AF"
              style={{
                flex: 1,
                backgroundColor: '#F1F5F9',
                borderRadius: 22,
                paddingHorizontal: 14,
                paddingVertical: 10,
                color: colors.navy,
                marginRight: 8,
                outlineStyle: 'none',
              } as any}
            />
            <TouchableOpacity
              disabled={sending}
              onPress={() => send()}
              style={{ backgroundColor: colors.green, opacity: sending ? 0.6 : 1, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10 }}
            >
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>
                {sending ? '…' : 'Send'}
              </Text>
            </TouchableOpacity>
          </Row>
        </>
      ) : (
        <View style={{ padding: 14, backgroundColor: '#F1F5F9', borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
            🔒 This conversation is closed for new messages. Full history is preserved for dispute protection.
          </Text>
        </View>
      )}
    </View>
  );
}
