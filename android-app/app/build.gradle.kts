plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.moodoriginal.store"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.moodoriginal.store"
        minSdk = 24
        targetSdk = 34
        versionCode = 6
        versionName = "2.2.0"

        buildConfigField("String", "STORE_URL", "\"https://mood-original.vercel.app\"")
    }

    signingConfigs {
        create("moodSign") {
            storeFile = file("mood-signing.jks")
            storePassword = "mood2026pass"
            keyAlias = "moodkey"
            keyPassword = "mood2026pass"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("moodSign")
        }
        release {
            signingConfig = signingConfigs.getByName("moodSign")
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.recyclerview:recyclerview:1.3.2")
    implementation("com.github.bumptech.glide:glide:4.16.0")
}
