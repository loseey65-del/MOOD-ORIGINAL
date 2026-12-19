package com.moodoriginal.store

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy

class CartAdapter(
    private val currency: () -> String,
    private val onQtyDelta: (CartItem, Int) -> Unit,
    private val onRemove: (CartItem) -> Unit
) : RecyclerView.Adapter<CartAdapter.VH>() {

    private val items = mutableListOf<CartItem>()

    fun submitList(list: List<CartItem>) {
        items.clear()
        items.addAll(list)
        notifyDataSetChanged()
    }

    inner class VH(v: View) : RecyclerView.ViewHolder(v) {
        val ivCartImg: ImageView = v.findViewById(R.id.ivCartImg)
        val tvCartName: TextView = v.findViewById(R.id.tvCartName)
        val tvCartSizePrice: TextView = v.findViewById(R.id.tvCartSizePrice)
        val btnCartMinus: TextView = v.findViewById(R.id.btnCartMinus)
        val tvCartQty: TextView = v.findViewById(R.id.tvCartQty)
        val btnCartPlus: TextView = v.findViewById(R.id.btnCartPlus)
        val tvCartLineTotal: TextView = v.findViewById(R.id.tvCartLineTotal)
        val btnCartRemove: TextView = v.findViewById(R.id.btnCartRemove)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_cart, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = items.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        val item = items[position]
        val cur = currency()
        Glide.with(holder.itemView.context)
            .load(item.perfume.imageUrl)
            .diskCacheStrategy(DiskCacheStrategy.ALL)
            .placeholder(R.drawable.app_icon)
            .error(R.drawable.royal_crest)
            .centerCrop()
            .into(holder.ivCartImg)

        holder.tvCartName.text = item.perfume.name
        holder.tvCartSizePrice.text = "${item.sizeLabel} • ${item.unitPrice} $cur"
        holder.tvCartQty.text = item.qty.toString()
        holder.tvCartLineTotal.text = "${item.unitPrice * item.qty} $cur"

        holder.btnCartMinus.setOnClickListener { onQtyDelta(item, -1) }
        holder.btnCartPlus.setOnClickListener { onQtyDelta(item, 1) }
        holder.btnCartRemove.setOnClickListener { onRemove(item) }
    }
}
