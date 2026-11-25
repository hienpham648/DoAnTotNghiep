import { useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Avatar from '../../components/Avatar'
import JobCard from '../../components/JobCard'
import { ReviewCard, Stars } from '../../components/Stars'
import { ErrorBox, Loading, Section } from '../../components/ui'
import { publicApi } from '../../lib/api'
import { colors } from '../../lib/theme'
import { useApi } from '../../lib/useApi'

/** Trang nhà tuyển dụng: giới thiệu, các việc đang tuyển và đánh giá từ sinh viên. */
export default function CompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const page = useApi(() => publicApi.company(id), [id])
  const reviews = useApi(() => publicApi.companyReviews(id), [id])

  if (page.loading && !page.data) return <Loading />
  if (page.error || !page.data) return <ErrorBox message={page.error || 'Không tìm thấy nhà tuyển dụng.'} onRetry={page.reload} />
  const { company, openJobs } = page.data
  const r = reviews.data

  return (
    <ScrollView contentContainerStyle={{ paddingVertical: 16, gap: 12 }}>
      <View style={{ marginHorizontal: 16 }}>
        <Section>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar userId={company.id} size={64} role="employer" />
            <Text style={[styles.name, { flex: 1 }]}>{company.name}{company.verified ? '  ✓ Đã xác minh' : ''}</Text>
          </View>
          {company.industry || company.size ? (
            <Text style={styles.muted}>{[company.industry, company.size && `${company.size} nhân viên`].filter(Boolean).join(' · ')}</Text>
          ) : null}
          {company.address || company.city ? <Text style={styles.body}>{[company.address, company.city].filter(Boolean).join(', ')}</Text> : null}
          {company.description ? <Text style={styles.body}>{company.description}</Text> : null}
          {(company.contactName || company.phone || company.contactEmail || company.website) && (
            <View style={styles.contact}>
              {company.contactName ? <ContactRow icon="person-outline" label="Người phụ trách" value={company.contactName} /> : null}
              {company.phone ? <ContactRow icon="call-outline" label="Điện thoại" value={company.phone} onPress={() => void Linking.openURL(`tel:${company.phone!.replace(/[\s.()-]/g, '')}`)} /> : null}
              {company.contactEmail ? <ContactRow icon="mail-outline" label="Email" value={company.contactEmail} onPress={() => void Linking.openURL(`mailto:${company.contactEmail}`)} /> : null}
              {company.website ? <ContactRow icon="globe-outline" label="Website" value={company.website} onPress={() => void Linking.openURL(company.website!.startsWith('http') ? company.website! : `https://${company.website}`)} /> : null}
            </View>
          )}
          {r && r.count > 0 && r.average != null && (
            <View style={styles.rating}>
              <Text style={styles.avg}>{r.average.toFixed(1)}</Text>
              <View>
                <Stars value={r.average} size={18} />
                <Text style={styles.muted}>{r.count} đánh giá từ sinh viên</Text>
              </View>
            </View>
          )}
        </Section>
      </View>

      <Text style={styles.heading}>Đang tuyển ({openJobs.length})</Text>
      {openJobs.length === 0 && <Text style={[styles.muted, { marginHorizontal: 16 }]}>Hiện chưa có tin nào đang tuyển.</Text>}
      {openJobs.map(j => <JobCard key={j.id} job={j} />)}

      {r && r.items.length > 0 && (
        <>
          <Text style={styles.heading}>Đánh giá</Text>
          <View style={{ marginHorizontal: 16, gap: 10 }}>
            {r.items.map(x => <ReviewCard key={x.id} review={x} />)}
          </View>
        </>
      )}
    </ScrollView>
  )
}

/** Một dòng thông tin liên hệ: bấm vào để gọi, gửi email hoặc mở website. */
function ContactRow({ icon, label, value, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={styles.contactRow}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <View style={{ flex: 1 }}>
        <Text style={styles.contactLabel}>{label}</Text>
        <Text style={[styles.contactValue, onPress && { color: colors.brand700 }]} selectable={!onPress}>{value}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  contact: { gap: 12, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 12, marginTop: 4 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  contactLabel: { fontSize: 12, color: colors.textMuted },
  contactValue: { fontSize: 14, color: colors.text },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  body: { fontSize: 14, color: colors.text, lineHeight: 21 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  avg: { fontSize: 32, fontWeight: '800', color: colors.text },
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginHorizontal: 16, marginTop: 8 },
})
