package com.moodoriginal.store

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy

class PerfumeAdapter(
    private val currency: () -> String,
    private val onAddClick: (Perfume, String) -> Unit,
    private val onDetailsClick: (Perfume, String) -> Unit
) : RecyclerView.Adapter<PerfumeAdapter.VH>() {

    private val items = mutableListOf<Perfume>()
    private val selectedSizes = mutableMapOf<String, String>()

    fun submitList(list: List<Perfume>) {
        items.clear()
        items.addAll(list)
        notifyDataSetChanged()
    }

    private fun getSize(p: Perfume): String {
        val current = selectedSizes[p.id]
        if (current == "30ml" && p.available30ml) return "30ml"
        if (current == "50ml" && p.available50ml) return "50ml"
        return if (p.available50ml) "50ml" else "30ml"
    }

    inner class VH(v: View) : RecyclerView.ViewHolder(v) {
        val tvMoodBadge: TextView = v.findViewById(R.id.tvMoodBadge)
        val tvBestsellerBadge: TextView = v.findViewById(R.id.tvBestsellerBadge)
        val ivPerfumeImage: ImageView = v.findViewById(R.id.ivPerfumeImage)
        val tvConcentration: TextView = v.findViewById(R.id.tvConcentration)
        val tvPerfumeName: TextView = v.findViewById(R.id.tvPerfumeName)
        val tvPerfumeEnglish: TextView = v.findViewById(R.id.tvPerfumeEnglish)
        val tvPrice: TextView = v.findViewById(R.id.tvPrice)
        val tvTagline: TextView = v.findViewById(R.id.tvTagline)
        val btnSize30: TextView = v.findViewById(R.id.btnSize30)
        val btnSize50: TextView = v.findViewById(R.id.btnSize50)
        val btnDetails: TextView = v.findViewById(R.id.btnDetails)
        val btnAddBag: TextView = v.findViewById(R.id.btnAddBag)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_perfume, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = items.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        val p = items[position]
        val ctx = holder.itemView.context
        val size = getSize(p)
        val cur = currency()

        holder.tvMoodBadge.text = p.mood
        holder.tvBestsellerBadge.visibility = if (p.isBestseller) View.VISIBLE else View.GONE
        holder.tvConcentration.text = p.concentration
        holder.tvPerfumeName.text = p.name
        holder.tvPerfumeEnglish.text = p.englishName
        holder.tvTagline.text = p.tagline

        Glide.with(ctx)
            .load(p.imageUrl)
            .diskCacheStrategy(DiskCacheStrategy.ALL)
            .placeholder(R.drawable.app_icon)
            .error(R.drawable.royal_crest)
            .centerCrop()
            .into(holder.ivPerfumeImage)

        val price = if (size == "30ml") p.price30ml else p.price50ml
        holder.tvPrice.text = "$price $cur"

        holder.btnSize30.visibility = if (p.available30ml) View.VISIBLE else View.GONE
        holder.btnSize50.visibility = if (p.available50ml) View.VISIBLE else View.GONE
        holder.btnSize30.text = "30 مل • ${p.price30ml}"
        holder.btnSize50.text = "50 مل • ${p.price50ml}"

        if (size == "30ml") {
            holder.btnSize30.setBackgroundResource(R.drawable.bg_pill_dark)
            holder.btnSize30.setTextColor(ContextCompat.getColor(ctx, R.color.gold_light))
            holder.btnSize50.setBackgroundResource(R.drawable.bg_size_unselected)
            holder.btnSize50.setTextColor(ContextCompat.getColor(ctx, R.color.white))
        } else {
            holder.btnSize50.setBackgroundResource(R.drawable.bg_pill_dark)
            holder.btnSize50.setTextColor(ContextCompat.getColor(ctx, R.color.gold_light))
            holder.btnSize30.setBackgroundResource(R.drawable.bg_size_unselected)
            holder.btnSize30.setTextColor(ContextCompat.getColor(ctx, R.color.white))
        }

        holder.btnSize30.setOnClickListener {
            selectedSizes[p.id] = "30ml"
            notifyItemChanged(holder.bindingAdapterPosition)
        }
        holder.btnSize50.setOnClickListener {
            selectedSizes[p.id] = "50ml"
            notifyItemChanged(holder.bindingAdapterPosition)
        }

        holder.ivPerfumeImage.setOnClickListener { onDetailsClick(p, getSize(p)) }
        holder.btnDetails.setOnClickListener { onDetailsClick(p, getSize(p)) }

        holder.btnAddBag.isEnabled = p.inStock
        holder.btnAddBag.text = if (p.inStock) "أضف للحقيبة" else "غير متوفر"
        holder.btnAddBag.setOnClickListener {
            if (p.inStock) onAddClick(p, getSize(p))
        }
    }
}
