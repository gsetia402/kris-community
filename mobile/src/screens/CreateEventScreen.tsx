import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { eventsApi } from '../api/events';
import { communitiesApi } from '../api/communities';
import { tagsApi } from '../api/tags';
import { categoriesApi, Category } from '../api/categories';
import { TournamentEntryType } from '../api/tournaments';
import { RACKET_CATEGORIES, TournamentCategory, isTeamOnlySport, formatCategoryLabel } from '../lib/sports';
import { pickImage, toDataUri } from '../lib/images';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const STEPS = ['Basic', 'Date & Time', 'Location', 'Details', 'Review'];
const SPORTS_PRESETS = ['Badminton', 'Cricket', 'Tennis', 'Table Tennis', 'Football', 'Basketball', 'Chess'];
const INTEREST_TAGS = new Set([
  'Travel', 'Motorcycles', 'Sports', 'Photography', 'Music', 'Volunteering',
  'Gaming', 'Food', 'Fitness', 'Technology', 'Nature', 'Social',
]);

interface Props {
  communityId: string;
  initialIsTournament?: boolean;
  onCreated: (id: string) => void;
  onBack?: () => void;
}

export function CreateEventScreen({ communityId, initialIsTournament = false, onCreated, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [isTournament, setIsTournament] = useState(initialIsTournament);
  const [sport, setSport] = useState('Badminton');
  const [selectedCategories, setSelectedCategories] = useState<TournamentCategory[]>([
    'SINGLES',
    'DOUBLES',
  ]);
  const [prizePool, setPrizePool] = useState('');
  const [rules, setRules] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [type, setType] = useState<'FREE' | 'PAID'>('FREE');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [maxAttendees, setMaxAttendees] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [community, setCommunity] = useState<any>(null);
  const [ownerCommunities, setOwnerCommunities] = useState<any[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState(communityId);
  const [communityMenuOpen, setCommunityMenuOpen] = useState(false);
  const [picker, setPicker] = useState<'date' | 'endDate' | 'start' | 'end' | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [maxStep, setMaxStep] = useState(0);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [published, setPublished] = useState(false);
  const [createdEventId, setCreatedEventId] = useState('');

  useEffect(() => {
    Promise.all([
      communitiesApi.list({ limit: '50' }),
      tagsApi.list(),
      categoriesApi.list(),
    ]).then(([communitiesResponse, tagsResponse, categoriesResponse]) => {
      const owners = (communitiesResponse.data.communities || [])
        .filter((item: any) => item.membership?.role === 'OWNER');
      setOwnerCommunities(owners);
      const initial = owners.find((item: any) => item.id === communityId) || owners[0];
      if (initial) {
        setSelectedCommunityId(initial.id);
        setCommunity(initial);
      }
      const loadedCategories = categoriesResponse.data.categories || [];
      setCategories(loadedCategories);
      if (initialIsTournament) {
        const sportsCat = loadedCategories.find((c: Category) => c.slug === 'sports-fitness');
        if (sportsCat) setSelectedCategory(sportsCat);
        setMaxAttendees('16');
      }
      setTags((tagsResponse.data.tags || []).filter((tag: any) => INTEREST_TAGS.has(tag.name) || tag.category?.slug));
    }).catch(() => {
      Alert.alert('Error', 'Could not load event setup data.');
    }).finally(() => setLoadingCommunity(false));
  }, [communityId]);

  async function pickCover() {
    const picked = await pickImage({ allowsEditing: true, aspect: [16, 9], quality: 0.7 });
    if (picked) setCoverImageUrl(toDataUri(picked));
  }

  function toggleTag(name: string) {
    setSelectedTags((current) => current.includes(name)
      ? current.filter((tag) => tag !== name)
      : [...current, name].slice(0, 5));
  }

  function formatDate(value: Date | null) {
    return value ? value.toLocaleDateString('en-CA') : '';
  }

  function formatTime(value: Date | null) {
    return value ? value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
  }

  function canContinue() {
    if (step === 0) return title.trim().length > 0 && !!selectedCommunityId && (!isTournament || sport.trim().length > 0);
    if (step === 1) return !!date && !!startTime && !!endTime && (!isMultiDay || !!endDate);
    if (step === 2) return location.trim().length > 0;
    if (step === 3) return description.trim().length > 0;
    return true;
  }

  function mergeDateTime(day: Date | null, time: Date | null) {
    if (!day || !time) return undefined;
    const value = new Date(day);
    value.setHours(time.getHours(), time.getMinutes(), 0, 0);
    return value.toISOString();
  }

  async function submit() {
    setSubmitError(null);
    setLoading(true);
    try {
      const selectedDay = date || new Date();
      const finalEndDay = isMultiDay ? endDate : selectedDay;
      const parsedMax = maxAttendees ? parseInt(maxAttendees, 10) : undefined;
      const isTravelEvent = !isTournament && selectedCategory?.slug === 'travel-adventure';
      const teamOnly = isTeamOnlySport(sport);
      const effectiveCategories: TournamentCategory[] = teamOnly
        ? ['TEAM']
        : selectedCategories.length > 0
          ? selectedCategories
          : ['SINGLES'];
      const derivedEntryType: TournamentEntryType = teamOnly
        ? 'TEAM'
        : effectiveCategories.includes('DOUBLES') || effectiveCategories.includes('MIXED_DOUBLES')
          ? 'DOUBLES'
          : 'SINGLES';
      const response = await eventsApi.create(selectedCommunityId, {
        title: title.trim(),
        description: description.trim(),
        coverImageUrl: coverImageUrl || undefined,
        type,
        price: type === 'PAID' ? parseFloat(price) || 0 : undefined,
        currency: type === 'PAID' ? 'INR' : undefined,
        location: location.trim(),
        destination: isTravelEvent ? (destination.trim() || undefined) : undefined,
        startTime: mergeDateTime(selectedDay, startTime),
        endTime: mergeDateTime(finalEndDay || selectedDay, endTime),
        maxAttendees: parsedMax,
        tags: Array.from(new Set([selectedCategory?.name, ...(isTournament ? [sport.trim()] : []), ...selectedTags].filter(Boolean))) as string[],
        ...(isTournament
          ? {
              tournament: {
                sport: sport.trim(),
                format: 'KNOCKOUT',
                entryType: derivedEntryType,
                categories: effectiveCategories,
                maxEntries: parsedMax && parsedMax >= 2 ? parsedMax : 16,
                prizePool: prizePool.trim() || undefined,
                rules: rules.trim() || undefined,
              },
            }
          : {}),
      });
      setCreatedEventId(response.data.event.id);
      setPublished(true);
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'Could not create event';
      setSubmitError(message);
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  }

  if (loadingCommunity) return <Loading message="Preparing event creation..." />;

  if (published) {
    return (
      <View style={styles.successScreen}>
        <View style={styles.successIcon}><Ionicons name="calendar" size={42} color={colors.primary} /></View>
        <Text style={styles.successTitle}>{isTournament ? 'Tournament Published!' : 'Event Published!'}</Text>
        <Text style={styles.successMessage}>
          {isTournament ? 'Your tournament is live. Members can register and you can generate brackets once entries are in.' : 'Your event is live. Share it with your community.'}
        </Text>
        <TouchableOpacity onPress={() => onCreated(createdEventId)} style={styles.successButton} activeOpacity={0.85}>
          <Text style={styles.successButtonText}>Back to Community</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stepContent = () => {
    if (step === 0) {
      return (
        <View>
          <View style={styles.multiDayRow}>
            <View style={styles.multiDayCopy}>
              <Text style={styles.multiDayTitle}>🏆 Tournament mode</Text>
              <Text style={styles.multiDayHint}>Enable brackets/fixtures, singles/doubles registration, and live scoring.</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setIsTournament((v) => {
                  const next = !v;
                  if (next) {
                    const sportsCat = categories.find((c) => c.slug === 'sports-fitness');
                    if (sportsCat) setSelectedCategory(sportsCat);
                    if (!maxAttendees) setMaxAttendees('16');
                  }
                  return next;
                });
              }}
              style={[styles.switch, isTournament && styles.switchActive]}
            >
              <View style={[styles.switchThumb, isTournament && styles.switchThumbActive]} />
            </TouchableOpacity>
          </View>
          <Input
            label={isTournament ? 'Tournament title' : 'Event title'}
            placeholder={isTournament ? 'e.g. Pune Badminton Open' : 'e.g. Morning Ride to Lonavala'}
            value={title}
            onChangeText={setTitle}
          />
          {isTournament ? (
            <View style={styles.tournamentBox}>
              <Text style={styles.label}>Sport</Text>
              <View style={styles.tags}>
                {SPORTS_PRESETS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setSport(item)}
                    style={[styles.tag, sport === item && styles.tagActive]}
                  >
                    <Text style={[styles.tagText, sport === item && styles.tagTextActive]}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Input label="Custom sport" placeholder="e.g. Badminton" value={sport} onChangeText={setSport} />

              {isTeamOnlySport(sport) ? (
                <Text style={styles.multiDayHint}>
                  Team sport — participants will register with their Team Name.
                </Text>
              ) : (
                <>
                  <Text style={styles.label}>Entry categories (select one or more)</Text>
                  <View style={styles.tags}>
                    {RACKET_CATEGORIES.map((cat) => {
                      const active = selectedCategories.includes(cat.value);
                      return (
                        <TouchableOpacity
                          key={cat.value}
                          onPress={() => {
                            setSelectedCategories((prev) => {
                              if (prev.includes(cat.value)) {
                                return prev.length > 1 ? prev.filter((x) => x !== cat.value) : prev;
                              }
                              return [...prev, cat.value];
                            });
                          }}
                          style={[styles.tag, active && styles.tagActive]}
                        >
                          <Text style={[styles.tagText, active && styles.tagTextActive]}>
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}
            </View>
          ) : null}
          <Text style={styles.label}>Organizing community</Text>
          <TouchableOpacity onPress={() => setCommunityMenuOpen((open) => !open)} style={styles.selectBox} activeOpacity={0.8}>
            <Text style={styles.selectText}>{community?.name || 'Select an owned community'}</Text>
            <Ionicons name={communityMenuOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textLight} />
          </TouchableOpacity>
          {communityMenuOpen ? (
            <View style={styles.communityMenu}>
              {ownerCommunities.length === 0 ? <Text style={styles.emptyMenuText}>You do not own any communities.</Text> : ownerCommunities.map((item: any) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.communityOption}
                  onPress={() => { setSelectedCommunityId(item.id); setCommunity(item); setCommunityMenuOpen(false); }}
                >
                  <Text style={styles.communityOptionName}>{item.name}</Text>
                  <Text style={styles.communityOptionCity}>{item.city || 'Global'}</Text>
                  {item.id === selectedCommunityId ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          <TouchableOpacity onPress={pickCover} activeOpacity={0.8} style={styles.coverPicker}>
            {coverImageUrl ? <Image source={{ uri: coverImageUrl }} style={styles.coverPreview} /> : <>
              <Ionicons name="camera-outline" size={24} color={colors.textMuted} />
              <Text style={styles.coverPickerText}>Add event cover photo</Text>
            </>}
          </TouchableOpacity>
        </View>
      );
    }

    if (step === 1) {
      const pickerValue = picker === 'date' ? (date || new Date())
        : picker === 'endDate' ? (endDate || date || new Date())
        : picker === 'start' ? (startTime || new Date())
        : (endTime || new Date());
      const pickerMode = picker === 'date' || picker === 'endDate' ? 'date' : 'time';

      const renderWebInput = (
        inputType: 'date' | 'time',
        value: string,
        onChangeVal: (val: string) => void
      ) =>
        React.createElement('input', {
          type: inputType,
          value,
          onChange: (e: any) => onChangeVal(e.target.value),
          style: {
            flex: 1,
            marginLeft: 8,
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            fontSize: 15,
            color: colors.text,
            fontFamily: 'inherit',
            height: '100%',
            cursor: 'pointer',
          },
        });

      const parseWebDate = (val: string, setter: (d: Date | null) => void) => {
        if (!val) { setter(null); return; }
        const [y, m, d] = val.split('-').map(Number);
        if (y && m && d) setter(new Date(y, m - 1, d));
      };

      const parseWebTime = (val: string, setter: (d: Date | null) => void) => {
        if (!val) { setter(null); return; }
        const [hh, mm] = val.split(':').map(Number);
        if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
          const next = new Date();
          next.setHours(hh, mm, 0, 0);
          setter(next);
        }
      };

      return (
        <View>
          <Text style={styles.label}>Date</Text>
          {Platform.OS === 'web' ? (
            <View style={styles.inputWithIcon}>
              <Ionicons name="calendar-outline" size={16} color={colors.textLight} />
              {renderWebInput('date', formatDate(date), (v) => parseWebDate(v, setDate))}
            </View>
          ) : (
            <TouchableOpacity onPress={() => setPicker('date')} style={styles.inputWithIcon}>
              <Ionicons name="calendar-outline" size={16} color={colors.textLight} />
              <Text style={styles.pickerText}>{date ? formatDate(date) : 'Select date'}</Text>
            </TouchableOpacity>
          )}
          <View style={styles.multiDayRow}>
            <View style={styles.multiDayCopy}>
              <Text style={styles.multiDayTitle}>Multi-day event</Text>
              <Text style={styles.multiDayHint}>Use this for trips and events spanning multiple days.</Text>
            </View>
            <TouchableOpacity onPress={() => setIsMultiDay((value) => !value)} style={[styles.switch, isMultiDay && styles.switchActive]}>
              <View style={[styles.switchThumb, isMultiDay && styles.switchThumbActive]} />
            </TouchableOpacity>
          </View>
          {isMultiDay ? (
            <>
              <Text style={styles.label}>End date</Text>
              {Platform.OS === 'web' ? (
                <View style={styles.inputWithIcon}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textLight} />
                  {renderWebInput('date', formatDate(endDate), (v) => parseWebDate(v, setEndDate))}
                </View>
              ) : (
                <TouchableOpacity onPress={() => setPicker('endDate')} style={styles.inputWithIcon}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textLight} />
                  <Text style={styles.pickerText}>{endDate ? formatDate(endDate) : 'Select end date'}</Text>
                </TouchableOpacity>
              )}
            </>
          ) : null}
          <Text style={styles.label}>Start time</Text>
          {Platform.OS === 'web' ? (
            <View style={styles.inputWithIcon}>
              <Ionicons name="time-outline" size={16} color={colors.textLight} />
              {renderWebInput('time', formatTime(startTime), (v) => parseWebTime(v, setStartTime))}
            </View>
          ) : (
            <TouchableOpacity onPress={() => setPicker('start')} style={styles.inputWithIcon}>
              <Ionicons name="time-outline" size={16} color={colors.textLight} />
              <Text style={styles.pickerText}>{startTime ? formatTime(startTime) : 'Select start time'}</Text>
            </TouchableOpacity>
          )}
          <Text style={styles.label}>End time</Text>
          {Platform.OS === 'web' ? (
            <View style={styles.inputWithIcon}>
              <Ionicons name="time-outline" size={16} color={colors.textLight} />
              {renderWebInput('time', formatTime(endTime), (v) => parseWebTime(v, setEndTime))}
            </View>
          ) : (
            <TouchableOpacity onPress={() => setPicker('end')} style={styles.inputWithIcon}>
              <Ionicons name="time-outline" size={16} color={colors.textLight} />
              <Text style={styles.pickerText}>{endTime ? formatTime(endTime) : 'Select end time'}</Text>
            </TouchableOpacity>
          )}
          {Platform.OS !== 'web' && picker ? (
            <DateTimePicker
              value={pickerValue}
              mode={pickerMode}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onValueChange={(_, value) => {
                if (picker === 'date') setDate(value);
                if (picker === 'endDate') setEndDate(value);
                if (picker === 'start') setStartTime(value);
                if (picker === 'end') setEndTime(value);
                if (Platform.OS !== 'ios') setPicker(null);
              }}
              onDismiss={() => setPicker(null)}
            />
          ) : null}
          {Platform.OS === 'ios' && picker ? <Button title="Done" onPress={() => setPicker(null)} style={styles.pickerDone} /> : null}
        </View>
      );
    }

    if (step === 2) {
      const isTravelEvent = !isTournament && selectedCategory?.slug === 'travel-adventure';
      return (
        <View>
          <Text style={styles.label}>{isTravelEvent ? 'Start location' : 'Venue'}</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="location-outline" size={16} color={colors.textLight} />
            <TextInput
              style={styles.iconInput}
              placeholder={
                isTravelEvent
                  ? 'e.g. Mumbai'
                  : isTournament
                    ? 'e.g. Deccan Gymkhana Courts, Pune'
                    : 'e.g. Venue name & address'
              }
              placeholderTextColor={colors.textMuted}
              value={location}
              onChangeText={setLocation}
            />
          </View>
          {isTravelEvent ? (
            <>
              <Text style={styles.label}>Destination (optional)</Text>
              <View style={styles.inputWithIcon}>
                <Ionicons name="navigate-outline" size={16} color={colors.textLight} />
                <TextInput style={styles.iconInput} placeholder="e.g. Ladakh" placeholderTextColor={colors.textMuted} value={destination} onChangeText={setDestination} />
              </View>
            </>
          ) : null}
          <View style={styles.mapPreview}>
            <Text style={styles.mapEmoji}>🗺️</Text>
            <Text style={styles.mapText}>{location ? location : 'Venue preview'}</Text>
          </View>
        </View>
      );
    }

    if (step === 3) {
      return (
        <View>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="What can participants expect?"
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
          />
          <Input
            label={isTournament ? 'Max entries (players / teams)' : 'Max participants'}
            placeholder={isTournament ? '16' : '50'}
            value={maxAttendees}
            onChangeText={setMaxAttendees}
            keyboardType="numeric"
          />
          {isTournament ? (
            <>
              <Input
                label="Prize pool (optional)"
                placeholder="e.g. ₹10,000 + Trophies"
                value={prizePool}
                onChangeText={setPrizePool}
              />
              <Text style={styles.label}>Tournament rules <Text style={styles.optional}>Optional</Text></Text>
              <TextInput
                style={[styles.descriptionInput, { height: 96 }]}
                placeholder="e.g. Best of 3 sets to 21 points, report 15 mins early"
                placeholderTextColor={colors.textMuted}
                value={rules}
                onChangeText={setRules}
                multiline
                textAlignVertical="top"
              />
            </>
          ) : null}
          <Text style={styles.label}>Participation fee</Text>
          <View style={styles.feeRow}>
            <TouchableOpacity onPress={() => setType('FREE')} style={[styles.feeButton, type === 'FREE' && styles.feeButtonActive]}>
              <Text style={[styles.feeText, type === 'FREE' && styles.feeTextActive]}>Free 🎉</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setType('PAID')} style={[styles.feeButton, type === 'PAID' && styles.feeButtonActive]}>
              <Text style={[styles.feeText, type === 'PAID' && styles.feeTextActive]}>Paid 💳</Text>
            </TouchableOpacity>
          </View>
          {type === 'PAID' ? <Input label="Amount" placeholder="899" value={price} onChangeText={setPrice} keyboardType="numeric" /> : null}
          <Text style={styles.label}>Main category</Text>
          <View style={styles.tags}>
            {categories.map((category) => (
              <TouchableOpacity key={category.id} onPress={() => { setSelectedCategory(category); setSelectedTags([]); }} style={[styles.tag, selectedCategory?.id === category.id && styles.tagActive]}>
                <Text style={[styles.tagText, selectedCategory?.id === category.id && styles.tagTextActive]}>{category.icon || '•'} {category.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {selectedCategory ? (
            <>
              <Text style={styles.label}>Interests <Text style={styles.optional}>Optional</Text></Text>
              <View style={styles.tags}>
                {tags.filter((tag: any) => tag.category?.slug === selectedCategory.slug).map((tag: any) => (
                  <TouchableOpacity key={tag.id} onPress={() => toggleTag(tag.name)} style={[styles.tag, selectedTags.includes(tag.name) && styles.tagActive]}>
                    <Text style={[styles.tagText, selectedTags.includes(tag.name) && styles.tagTextActive]}>{tag.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </View>
      );
    }

    return (
      <View style={styles.reviewCard}>
        <View style={styles.reviewCover}>
          {coverImageUrl ? <Image source={{ uri: coverImageUrl }} style={styles.reviewCoverImage} /> : <View style={styles.reviewCoverFallback}><Text style={styles.reviewCoverEmoji}>🎉</Text></View>}
        </View>
        <View style={styles.reviewBody}>
          <Text style={styles.reviewTitle}>{title || (isTournament ? 'Your tournament' : 'Your event')}</Text>
          {isTournament ? (
            <Text style={styles.reviewMeta}>
              🏆 {sport} ·{' '}
              {isTeamOnlySport(sport)
                ? 'Team'
                : selectedCategories.map(formatCategoryLabel).join(', ')}
              {prizePool ? ` · Prize: ${prizePool}` : ''}
            </Text>
          ) : null}
          <Text style={styles.reviewMeta}>📅 {date ? formatDate(date) : 'Date TBD'} {startTime ? `· ${formatTime(startTime)}` : ''}{isMultiDay && endDate ? ` – ${formatDate(endDate)}` : ''}</Text>
          <Text style={styles.reviewMeta}>📍 {location || 'Location TBD'}{destination ? ` → ${destination}` : ''}</Text>
          <View style={styles.reviewDivider} />
          <Text style={styles.reviewHost}>🏍️ by {community?.name || 'Community'}</Text>
          {description ? <Text style={styles.reviewDescription}>{description}</Text> : null}
          <View style={styles.reviewInfoRow}>
            <Text style={styles.reviewInfo}>👥 {maxAttendees || 'Unlimited'} participants</Text>
            <Text style={styles.reviewInfo}>{type === 'PAID' ? `₹${price || '0'}` : 'Free 🎉'}</Text>
          </View>
        </View>
      </View>
    );
  };

  const titles = [
    [isTournament ? 'Tournament Setup' : 'Basic Details', isTournament ? 'Configure your tournament format and sport.' : "What's the event called?"],
    ['Date & Time', isTournament ? 'When is the tournament?' : 'When is the event?'],
    ['Location', isTournament ? 'Where are the matches being played?' : 'Where is the event happening?'],
    [isTournament ? 'Tournament Details' : 'Event Details', 'Describe what participants can expect.'],
    [isTournament ? 'Review your tournament' : 'Review your event', 'This is what participants will see.'],
  ];

  return (
    <View style={[styles.container, { minHeight: 0, overflow: 'hidden' }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          onPress={() => {
            setSubmitError(null);
            if (step > 0) setStep(step - 1);
            else onBack?.();
          }}
          style={styles.backLink}
        >
          <Ionicons name="arrow-back" size={18} color={colors.textLight} />
          <Text style={styles.backText}>{step > 0 ? 'Previous' : 'Back'}</Text>
        </TouchableOpacity>
        <View style={styles.progressRow}>
          {STEPS.map((label, index) => {
            const canJump = index <= maxStep || index <= step;
            return (
              <TouchableOpacity
                key={label}
                style={styles.progressItem}
                disabled={!canJump}
                onPress={() => {
                  setSubmitError(null);
                  setStep(index);
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.progressBar, index <= step && styles.progressBarActive]} />
                <Text style={[styles.progressLabel, index === step && styles.progressLabelActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <ScrollView style={{ flex: 1, minHeight: 0 }} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={Platform.OS === 'web'}>
        <Text style={styles.screenTitle}>{titles[step][0]}</Text>
        <Text style={styles.screenSubtitle}>{titles[step][1]}</Text>
        {stepContent()}
      </ScrollView>
      <View style={styles.footer}>
        {submitError ? (
          <View style={{ backgroundColor: '#FEE2E2', borderRadius: 10, padding: 10, marginBottom: 10 }}>
            <Text style={{ color: '#B91C1C', fontSize: 13, fontWeight: '500' }}>{submitError}</Text>
          </View>
        ) : null}
        <Button
          title={step === STEPS.length - 1 ? (isTournament ? 'Publish Tournament' : 'Publish Event') : 'Continue'}
          onPress={() => {
            setSubmitError(null);
            if (step === STEPS.length - 1) {
              submit();
            } else {
              const next = step + 1;
              setStep(next);
              setMaxStep((prev) => Math.max(prev, next));
            }
          }}
          disabled={!canContinue()}
          loading={loading}
          style={styles.footerButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: 20, paddingBottom: 16, backgroundColor: colors.surface },
  backLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  backText: { ...typography.body, color: colors.textLight, marginLeft: 4 },
  progressRow: { flexDirection: 'row', gap: 4, marginTop: spacing.lg },
  progressItem: { flex: 1, gap: 4 },
  progressBar: { height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressBarActive: { backgroundColor: colors.primary },
  progressLabel: { fontSize: 9, lineHeight: 14, color: colors.textMuted },
  progressLabelActive: { color: colors.primary, fontWeight: '600' },
  screenTitle: { ...typography.h2, color: colors.text, marginTop: spacing.md },
  screenSubtitle: { ...typography.body, color: colors.textLight, marginTop: 4, marginBottom: spacing.md },
  scroll: { paddingHorizontal: 20, paddingBottom: 28 },
  label: { ...typography.h4, color: colors.text, marginTop: spacing.md, marginBottom: 6 },
  selectBox: { height: 52, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { ...typography.body, color: colors.text, flex: 1 },
  communityMenu: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, marginTop: 6, ...shadows.small },
  communityOption: { minHeight: 56, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  communityOptionName: { flex: 1, ...typography.body, color: colors.text, fontWeight: '600' },
  communityOptionCity: { ...typography.caption, color: colors.textLight, marginRight: 10 },
  emptyMenuText: { ...typography.caption, color: colors.textLight, padding: 14 },
  coverPicker: { height: 128, marginTop: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, overflow: 'hidden' },
  coverPreview: { width: '100%', height: '100%' },
  coverPickerText: { ...typography.caption, color: colors.textLight, marginTop: 4 },
  inputWithIcon: { height: 52, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' },
  iconInput: { flex: 1, marginLeft: 8, color: colors.text, fontSize: 15 },
  pickerText: { flex: 1, marginLeft: 8, ...typography.body, color: colors.text },
  multiDayRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, paddingVertical: spacing.sm },
  multiDayCopy: { flex: 1, paddingRight: spacing.md },
  multiDayTitle: { ...typography.body, color: colors.text, fontWeight: '600' },
  multiDayHint: { ...typography.caption, color: colors.textLight, marginTop: 2 },
  switch: { width: 46, height: 26, borderRadius: 13, padding: 3, backgroundColor: colors.border },
  switchActive: { backgroundColor: colors.primary },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.card },
  switchThumbActive: { alignSelf: 'flex-end' },
  pickerDone: { marginTop: spacing.sm },
  mapPreview: { height: 160, marginTop: 16, borderRadius: 16, backgroundColor: '#F0F4F8', alignItems: 'center', justifyContent: 'center' },
  mapEmoji: { fontSize: 30 },
  mapText: { ...typography.caption, color: colors.textMuted, marginTop: 8 },
  descriptionInput: { height: 142, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, color: colors.text, fontSize: 15 },
  feeRow: { flexDirection: 'row', gap: 12 },
  feeButton: { flex: 1, height: 52, borderWidth: 1, borderColor: colors.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  feeButtonActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  feeText: { ...typography.body, color: colors.textLight, fontWeight: '600' },
  feeTextActive: { color: colors.primary },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  tagActive: { backgroundColor: colors.primaryLight },
  tagText: { fontSize: 11, color: colors.textLight },
  tagTextActive: { color: colors.primary, fontWeight: '700' },
  optional: { color: colors.textMuted, fontSize: 11, fontWeight: '400' },
  reviewCard: { backgroundColor: colors.card, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, ...shadows.card },
  reviewCover: { height: 144 },
  reviewCoverImage: { width: '100%', height: '100%' },
  reviewCoverFallback: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  reviewCoverEmoji: { fontSize: 56 },
  reviewBody: { padding: 16 },
  reviewTitle: { ...typography.h3, color: colors.text },
  reviewMeta: { ...typography.caption, color: colors.textLight, marginTop: 8 },
  reviewDivider: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12 },
  reviewHost: { ...typography.body, color: colors.textLight },
  reviewDescription: { ...typography.caption, color: colors.textLight, marginTop: 10, lineHeight: 18 },
  reviewInfoRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  reviewInfo: { ...typography.caption, color: colors.textLight },
  footer: { padding: 16, paddingBottom: 28, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  footerButton: { width: '100%' },
  successScreen: { flex: 1, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.secondaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { ...typography.h1, color: colors.text, textAlign: 'center' },
  successMessage: { ...typography.body, color: colors.textLight, textAlign: 'center', marginTop: 12 },
  successButton: { width: '100%', marginTop: 32, paddingVertical: 16, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center' },
  successButtonText: { ...typography.body, color: '#fff', fontWeight: '700' },
  tournamentBox: { marginTop: 8, marginBottom: 8, padding: 14, borderRadius: 14, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
});
