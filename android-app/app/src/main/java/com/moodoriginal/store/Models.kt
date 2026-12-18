package com.moodoriginal.store

data class Perfume(
    val id: String,
    val name: String,
    val englishName: String,
    val tagline: String,
    val description: String,
    val mood: String,
    val category: String,
    val price30ml: Int,
    val price50ml: Int,
    val available30ml: Boolean,
    val available50ml: Boolean,
    val topNote: String,
    val heartNote: String,
    val baseNote: String,
    val concentration: String,
    val longevity: String,
    val sillage: String,
    val imageUrl: String,
    val isBestseller: Boolean,
    val inStock: Boolean
)

data class SiteSettings(
    val brandName: String,
    val brandTagline: String,
    val currency: String,
    val whatsappNumber: String,
    val heroTitle: String,
    val heroHighlight: String,
    val heroSubtitle: String,
    val heroImageUrl: String,
    val packagingTitle: String,
    val packagingDescription: String,
    val packagingImageUrl: String,
    val whatsappGreeting: String,
    val moods: List<String>
)

data class CartItem(
    val perfume: Perfume,
    val size: String, // "30ml" or "50ml"
    var qty: Int
) {
    val sizeLabel: String get() = if (size == "30ml") "30 مل" else "50 مل"
    val unitPrice: Int get() = if (size == "30ml") perfume.price30ml else perfume.price50ml
}

data class AppReleaseInfo(
    val version: String,
    val buildNumber: Int,
    val apkUrl: String,
    val releaseNotes: String,
    val hasUpdate: Boolean,
    val forceBanner: Boolean
)
