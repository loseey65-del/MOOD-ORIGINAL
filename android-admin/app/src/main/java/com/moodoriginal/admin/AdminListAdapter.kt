package com.moodoriginal.admin

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import org.json.JSONObject

data class AdminCardItem(
    val id: String,
    val code: String,
    val badge: String,
    val title: String,
    val body: String,
    val primaryLabel: String,
    val secondaryLabel: String,
    val rawPhone: String = "",
    val extraText: String = "",
    val rawJson: JSONObject? = null
)

class AdminListAdapter(
    private val onCardClick: (AdminCardItem) -> Unit,
    private val onPrimary: (AdminCardItem) -> Unit,
    private val onSecondary: (AdminCardItem) -> Unit
) : RecyclerView.Adapter<AdminListAdapter.VH>() {

    private val items = mutableListOf<AdminCardItem>()

    fun submitList(list: List<AdminCardItem>) {
        items.clear()
        items.addAll(list)
        notifyDataSetChanged()
    }

    inner class VH(v: View) : RecyclerView.ViewHolder(v) {
        val tvCode: TextView = v.findViewById(R.id.tvCardCode)
        val tvBadge: TextView = v.findViewById(R.id.tvCardBadge)
        val tvTitle: TextView = v.findViewById(R.id.tvCardTitle)
        val tvBody: TextView = v.findViewById(R.id.tvCardBody)
        val btnDetails: TextView = v.findViewById(R.id.btnCardDetails)
        val btnPrimary: TextView = v.findViewById(R.id.btnCardPrimary)
        val btnSecondary: TextView = v.findViewById(R.id.btnCardSecondary)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_admin_card, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = items.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        val item = items[position]
        holder.tvCode.text = item.code
        holder.tvBadge.text = item.badge
        holder.tvTitle.text = item.title
        holder.tvBody.text = item.body
        holder.btnPrimary.text = item.primaryLabel
        holder.btnSecondary.text = item.secondaryLabel

        holder.itemView.setOnClickListener { onCardClick(item) }
        holder.btnDetails.setOnClickListener { onCardClick(item) }
        holder.btnPrimary.setOnClickListener { onPrimary(item) }
        holder.btnSecondary.setOnClickListener { onSecondary(item) }
    }
}
